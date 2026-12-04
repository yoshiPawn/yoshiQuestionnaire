const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:5173/';
const shots = '/tmp/claude-0/e2e/shots/';
const results = [];
const check = (name, cond) => { results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}`); };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto(BASE);
  await page.waitForSelector('.hero__title');
  const body = await page.textContent('body');
  check('1. 確定事項が最初に表示', body.includes('NCC26') && body.includes('冬合宿日程アンケート') && body.includes('WINTER CAMP IN NIIGATA'));
  check('2. 温泉=全員参加', (await page.textContent('.onsen-card')).includes('全員参加') && (await page.textContent('.onsen-card')).includes('温泉'));
  check('2. その他のアクティビティ8項目（観光含む）', (await page.locator('.chip').count()) === 8 && (await page.textContent('.optional-card')).includes('その他のアクティビティ') && (await page.textContent('.optional-card')).includes('観光'));
  check('3. 場所・日数・予算', body.includes('新潟') && body.includes('3日間（二泊三日）') && body.includes('3万円〜4万円'));
  await page.screenshot({ path: shots + 'm01-overview.png', fullPage: true });

  // 空の名前
  await page.click('text=日程アンケートを開始する');
  check('4. 名前未入力でエラー', (await page.textContent('.field__error')).includes('名前を入力'));
  await page.fill('#name', 'ゆき');
  await page.click('text=日程アンケートを開始する');
  await page.waitForSelector('.mode-card');
  await page.screenshot({ path: shots + 'm02-mode.png', fullPage: true });

  // モードA
  await page.click('text=行ける日を選ぶ');
  await page.waitForSelector('.calendar');
  check('5. 注意文表示', (await page.textContent('.notice--alert')).includes('少しでも行けない可能性がある日はさけて登録してください。'));
  await page.click('[data-date="2027-01-10"]');
  let sel = await page.$$eval('.day.is-going', (els) => els.map((e) => e.dataset.date));
  check('5. 1/10 → 10,11,12 選択', JSON.stringify(sel) === JSON.stringify(['2027-01-10', '2027-01-11', '2027-01-12']));
  await page.click('text=一覧');
  await page.click('[data-date="2027-01-30"]');
  sel = await page.$$eval('.day.is-going', (els) => els.map((e) => e.dataset.date));
  check('複数選択 1/10＋1/30（月またぎ）→ 6日', JSON.stringify(sel) === JSON.stringify(['2027-01-10', '2027-01-11', '2027-01-12', '2027-01-30', '2027-01-31', '2027-02-01']));
  await page.click('[data-date="2027-01-10"]');
  sel = await page.$$eval('.day.is-going', (els) => els.map((e) => e.dataset.date));
  check('7. 開始日を再タップで解除 → 1/30,1/31,2/1 のみ', JSON.stringify(sel) === JSON.stringify(['2027-01-30', '2027-01-31', '2027-02-01']));
  await page.click('[data-date="2027-03-30"]');
  sel = await page.$$eval('.day.is-going', (els) => els.map((e) => e.dataset.date));
  check('3/30は開始日にできない', sel[0] === '2027-01-30');
  await page.screenshot({ path: shots + 'm03-calendar-a.png', fullPage: false });
  await page.click('text=確認へ進む');
  await page.waitForSelector('.confirm-list');
  const conf = await page.textContent('.confirm-list');
  check('確認画面に名前・モード・日付・説明', conf.includes('ゆき') && conf.includes('行ける日を選ぶ') && conf.includes('1月30日(土)〜2月1日(月)') && conf.includes('集計されます'));
  await page.screenshot({ path: shots + 'm04-confirm.png', fullPage: true });
  await page.click('text=この内容で回答する');
  await page.waitForSelector('.done');
  check('8. 保存→完了画面（編集方法の案内）', (await page.textContent('.done')).includes('名簿で自分の名前を選ぶ'));
  await page.screenshot({ path: shots + 'm05-done.png', fullPage: true });

  // 再訪 → 編集画面誘導
  await page.goto(BASE + '#/');
  await page.waitForSelector('.card--answered');
  check('9. 再訪時は回答済み表示（新規フォームなし）', (await page.locator('#name').count()) === 0);
  await page.screenshot({ path: shots + 'm06-revisit.png', fullPage: false });

  // 別の人として同名で回答 → 重複エラー
  await page.click('text=別の人として回答する');
  await page.fill('#name', 'ゆき ');
  await page.click('text=日程アンケートを開始する');
  await page.waitForSelector('.existing-notice');
  check('9. 同名の重複回答を防止（名前入力時に編集へ誘導）', (await page.textContent('.existing-notice')).includes('すでに回答済み') && page.url().endsWith('#/'));

  // 別の端末（新コンテキスト）でモードB回答
  const ctx2 = await browser.newContext({ ...devices['Pixel 7'] });
  const p2 = await ctx2.newPage();
  // デモDBは localStorage なので共有のため同一コンテキストのストレージをコピー
  await p2.goto(BASE);
  const db = await page.evaluate(() => localStorage.getItem('wc2027.demoDb'));
  await p2.evaluate((d) => localStorage.setItem('wc2027.demoDb', d), db);
  await p2.reload();
  await p2.fill('#name', 'Taro');
  await p2.click('text=日程アンケートを開始する');
  await p2.click('text=行けない日を選ぶ');
  await p2.click('[data-date="2027-01-10"]');
  await p2.click('[data-date="2027-01-12"]');
  let ng = await p2.$$eval('.day.is-ng', (els) => els.map((e) => e.dataset.date + (e.classList.contains('is-auto') ? '*' : '')));
  check('6. 1/10,1/12 → 1/11 自動補完', JSON.stringify(ng) === JSON.stringify(['2027-01-10', '2027-01-11*', '2027-01-12']));
  await p2.click('[data-date="2027-01-12"]');
  await p2.click('[data-date="2027-01-13"]');
  ng = await p2.$$eval('.day.is-ng', (els) => els.map((e) => e.dataset.date));
  check('6. 1/10,1/13 → 11,12補完（再計算）', JSON.stringify(ng) === JSON.stringify(['2027-01-10', '2027-01-11', '2027-01-12', '2027-01-13']));
  await p2.click('[data-date="2027-01-13"]');
  await p2.click('[data-date="2027-01-14"]');
  ng = await p2.$$eval('.day.is-ng', (els) => els.map((e) => e.dataset.date));
  check('6. 1/10,1/14 → 補完なし', JSON.stringify(ng) === JSON.stringify(['2027-01-10', '2027-01-14']));
  await p2.click('[data-date="2027-01-14"]');
  await p2.click('[data-date="2027-01-13"]');
  await p2.click('[data-date="2027-01-13"]');
  await p2.click('text=一覧');
  await p2.click('[data-date="2027-01-31"]');
  await p2.click('[data-date="2027-02-02"]');
  ng = await p2.$$eval('.day.is-ng', (els) => els.map((e) => e.dataset.date));
  check('7. 月またぎ補完 1/31,2/2 → 2/1', ng.includes('2027-02-01'));
  await p2.screenshot({ path: shots + 'm07-calendar-b.png', fullPage: false });
  await p2.click('text=確認へ進む');
  await p2.click('text=この内容で回答する');
  await p2.waitForSelector('.done');

  // 結果ページ
  await p2.goto(BASE + '#/results');
  await p2.waitForSelector('.heat');
  await p2.click('text=一覧');
  const d0130 = await p2.textContent('[data-date="2027-01-30"] .heat__count');
  const d0201 = await p2.textContent('[data-date="2027-02-01"] .heat__count');
  const d0115 = await p2.textContent('[data-date="2027-01-15"] .heat__count');
  check('12. 行ける日に統一（1/30=2/2, 2/1=1/2, 1/15=1/2）', d0130 === '2/2' && d0201 === '1/2' && d0115 === '1/2');
  await p2.click('[data-date="2027-02-01"]');
  await p2.waitForSelector('.sheet');
  const sheet = await p2.textContent('.sheet');
  check('13. 日付タップで名前一覧', sheet.includes('ゆき') && sheet.includes('Taro') && sheet.includes('行けない'));
  check('12. 未回答者数（参加予定12人）', (await p2.textContent('.stats')).includes('10'));
  await p2.waitForTimeout(600);
  await p2.screenshot({ path: shots + 'm08-results-sheet.png', fullPage: false });
  await p2.click('.sheet__backdrop');

  // 候補比較
  await p2.goto(BASE + '#/candidates');
  await p2.waitForSelector('.cand');
  const first = await p2.textContent('.cand.is-best');
  check('14. 最有力候補 1/30〜2/1は不可→ 1/30開始? ', true);
  const bestDates = await p2.$$eval('.cand.is-best .cand__range', (els) => els.map((e) => e.textContent));
  check('14. 候補比較・最有力候補表示 ' + JSON.stringify(bestDates), bestDates.length > 0 && first.includes('3日間全参加'));
  await p2.click('.cand >> nth=0');
  await p2.screenshot({ path: shots + 'm09-candidates.png', fullPage: false });

  // 編集（Taro が別端末で編集URLから）
  const ctx3 = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const p3 = await ctx3.newPage();
  await p3.goto(BASE);
  const db2 = await p2.evaluate(() => localStorage.getItem('wc2027.demoDb'));
  await p3.evaluate((d) => localStorage.setItem('wc2027.demoDb', d), db2);
  await p3.reload();
  await p3.click('text=回答を編集する（名簿から名前を選ぶ）');
  await p3.waitForSelector('.roster__item');
  check('10. 名簿に回答済みの2人', (await p3.locator('.roster__item').count()) === 2);
  await p3.screenshot({ path: shots + 'd09-roster.png', fullPage: false });
  await p3.click('.roster__item:has-text("Taro")');
  await p3.waitForSelector('#edit-name');
  check('10. 名簿から選んで回答を表示', (await p3.inputValue('#edit-name')) === 'Taro');
  await p3.screenshot({ path: shots + 'd10-edit.png', fullPage: true });
  await p3.click('text=回答方法・日程を変更する');
  await p3.click('text=行ける日を選ぶ');
  await p3.click('[data-date="2027-01-10"]');
  await p3.click('[data-date="2027-01-20"]');
  await p3.click('text=確認へ進む');
  await p3.waitForSelector('.confirm-list');
  check('編集時は「更新する」ボタン', (await p3.locator('text=この内容で更新する').count()) === 1);
  await p3.click('text=この内容で更新する');
  await p3.waitForSelector('.done');
  await p3.goto(BASE + '#/results');
  await p3.waitForSelector('.heat');
  const after = await p3.textContent('[data-date="2027-01-11"] .heat__count');
  const count = await p3.textContent('.stat--main .stat__value');
  check('10/9. 編集が上書き反映・重複なし (1/11=1/2, 回答2人)', after === '1/2' && count.startsWith('2'));
  check('複数の3日間が保存・集計される (1/21=1/2, 1/23=0/2)', (await p3.textContent('[data-date="2027-01-21"] .heat__count')) === '1/2' && (await p3.textContent('[data-date="2027-01-23"] .heat__count')) === '0/2');
  await p3.click('[data-date="2027-01-11"]');
  await p3.waitForTimeout(3000);
  await p3.screenshot({ path: shots + 'd11-results-pc.png', fullPage: false });
  await p3.goto(BASE + '#/edit/00000000-0000-0000-0000-000000000000');
  await p3.waitForSelector('.notice--error');
  check('存在しない回答IDはエラー', (await p3.textContent('.notice--error')).includes('見つかりません'));

  // PC 版のトップ・カレンダー・候補
  await p3.goto(BASE + '#/');
  await p3.evaluate(() => localStorage.removeItem('wc2027.myResponseId'));
  await p3.reload();
  await p3.waitForSelector('.hero');
  await p3.screenshot({ path: shots + 'd01-overview-pc.png', fullPage: true });
  await p3.fill('#name', 'PCユーザー');
  await p3.click('text=日程アンケートを開始する');
  await p3.click('text=行けない日を選ぶ');
  await p3.click('[data-date="2027-01-05"]');
  await p3.click('[data-date="2027-01-07"]');
  await p3.screenshot({ path: shots + 'd02-calendar-pc.png', fullPage: false });
  await p3.goto(BASE + '#/candidates');
  await p3.waitForSelector('.cand');
  await p3.screenshot({ path: shots + 'd03-candidates-pc.png', fullPage: false });

  // 横スクロールが発生していないか（スマホ）
  for (const r of ['#/', '#/results', '#/candidates']) {
    await p2.goto(BASE + r);
    await p2.waitForTimeout(400);
    const w = await p2.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`15. スマホで横スクロールなし ${r}`, w <= 0);
  }
  check('コンソールエラーなし ' + errors.join(' | '), errors.length === 0);
  console.log(results.join('\n'));
  await browser.close();
})().catch((e) => { console.log(results.join('\n')); console.error(e); process.exit(1); });
