# NCC26 冬合宿日程アンケート ❄️

新潟で開催する冬合宿（2027年1月1日〜3月31日・二泊三日）の日程を決めるための Web アンケートアプリです。
スマートフォン優先のレスポンシブデザインで、複数人が別々の端末から回答・編集し、全員で集計結果を閲覧できます。

- フロントエンド：React 18 + Vite（HTML / CSS / JavaScript）
- データベース：Supabase（PostgreSQL + Row Level Security + RPC + Realtime）

---

## 1. 画面と機能

| # | 画面 | URL | 内容 |
|---|------|-----|------|
| ① | 確定事項・概要 | `#/` | 場所・日数・予算・活動内容（温泉は「全員参加」、他8項目は「その他のアクティビティ」） |
| ② | 名前入力 | `#/`（概要の下） | 名前（Discord名、ニックネーム）を入力して開始 |
| ③ | 回答モード選択 | `#/mode` | A：行ける日を選ぶ / B：行けない日を選ぶ |
| ④ | 日程回答カレンダー | `#/calendar` | 注意文・操作説明・1〜3月カレンダー（月切替 / 3か月一覧） |
| ⑤ | 回答内容確認 | `#/confirm` | 名前・モード・選択日・説明を確認して保存 |
| ⑥ | 回答完了 | `#/done` | 保存完了・編集方法の案内 |
| ⑦ | 回答編集 | `#/edit` → `#/edit/<回答ID>` | 回答済みの名簿から名前を選び、名前・モード・日程を編集して上書き |
| ⑧ | 集計結果（公開） | `#/results` | 色分けカレンダー、日付タップで行ける人/行けない人 |
| ⑨ | 3日間候補比較（公開） | `#/candidates` | 開始日 1/1〜3/29 の全88候補を比較 |

### 日程選択ルール
- **モードA（行ける日）**：タップした日を1日目として3日間を自動選択。別の日をタップすると3日間を追加（複数可・重なりはまとめる）。「開始」の日をもう一度タップでその3日間を解除。3日間が3/31を超えないよう開始日は3/29まで。
- **モードB（行けない日）**：複数選択可。隣り合う行けない日の間に3日間の空きがなければ間の日を自動補完（1/10と1/13 → 1/11・1/12 を補完、1/10と1/14 → 補完しない）。選択変更のたびに再計算。
- 月またぎ（1/31→2/1、2/28→3/1）も正しく処理。期間外は選択不可。

### 集計ルール（両モードを「行ける日」に統一）
- モードA：選んだ3日間 = 行ける、それ以外 = 行けない
- モードB：選んだ日（補完含む）= 行けない、それ以外 = 行ける
- 色分け：緑＝行ける人7割以上 / 黄＝4〜7割 / 赤＝4割未満 / 灰＝回答なし（回答者数の増減に合わせて割合を再計算）
- 候補比較は「3日間すべて参加できる人数」→「延べ参加可能人数」→日付の順に並べ、最上位を「最有力候補」として表示（自動確定はしません）

---

## 2. 重複防止・編集・アクセス制御

```
responses     … 回答データ（名前・モード・日付・日時）  anon: SELECT のみ
app_settings  … 参加予定人数                            anon: SELECT のみ
書き込み       … SECURITY DEFINER の RPC 関数のみ（submit_response / update_response）
```

- **1人1件**：名前を正規化（全角/半角・大文字小文字・空白の違いを同一視）した `name_key` に UNIQUE 制約。同時送信でも二重登録されません。
  名前入力の時点で既存の回答と照合し、同じ名前なら新規回答ではなく編集へ案内します。
- **編集**：トップの「回答を編集する」→ 回答済みの名簿から自分の名前を選ぶだけで編集できます（URLやパスワードの管理は不要）。編集は既存の回答を上書きするので、集計が重複することはありません。
- **再訪時**：同じ端末から開くと、新規フォームではなく「回答済み → 編集」を表示します（端末には回答IDのみ保存。回答データ自体は DB）。
- **入力検証**：期間・モード・日付の規則はフロントエンドとサーバー（SQL関数）の両方で検証。テーブルへの直接の INSERT/UPDATE/DELETE は権限と RLS で拒否しています。
- フロントエンドに置くのは **anon（公開）キーのみ**。service_role キーは使いません。

> ⚠️ **注意（運用上の前提）**：編集は名簿から名前を選ぶだけで行えるため、本人確認はしていません。URLを知っている人なら誰でも他の人の回答を書き換えられます。
> 仲間内での利用を前提とした仕様です。アプリのURLは参加メンバー内だけで共有してください。万一いたずらがあった場合は `supabase/admin.sql` で確認・削除できます。

---

## 3. セットアップ

### 3-1. 必要なもの
- Node.js 18 以上（推奨 20 / 22）
- Supabase アカウント（無料プランで可）

### 3-2. Supabase プロジェクトの作成
1. https://supabase.com にサインインし **New project** を作成
2. Project name（例：`winter-camp-2027`）、Database Password、Region（`Northeast Asia (Tokyo)` 推奨）を入力して作成
3. 作成完了まで1〜2分待つ

### 3-3. データベースの初期設定
1. 左メニュー **SQL Editor** → **New query**
2. `supabase/schema.sql` の内容をすべて貼り付けて **Run**
   - テーブル・RLS・RPC 関数・Realtime 設定がまとめて作成されます（再実行しても安全）
   - 以前の「編集用URL」版の SQL を実行済みの場合も、そのまま上から実行すれば移行できます（回答データは残ります）
3. （任意）全参加予定人数を設定すると結果ページに「未回答 ◯人」が表示されます：
   ```sql
   update public.app_settings set expected_total = 12 where id = 1;
   ```
   その他の管理用 SQL（回答の確認・削除など）は `supabase/admin.sql` を参照。

### 3-4. 環境変数の設定
1. Supabase の **Project Settings → API**（新しいUIでは **Project Settings → API Keys / Data API**）を開く
2. 次の2つをコピー
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public** キー（または **Publishable key** `sb_publishable_...`）→ `VITE_SUPABASE_ANON_KEY`
3. `.env.example` をコピーして `.env` を作成し、値を貼り付け

```bash
cp .env.example .env
```

```
VITE_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...（anon public キー）
```

> ⚠️ `service_role` / `secret` キーは絶対に `.env` に書かないでください。`VITE_` で始まる値はブラウザに公開されます。

### 3-5. 起動

```bash
npm install
```

```bash
npm run dev
```

ブラウザで http://localhost:5173 を開きます。同じWi-Fiのスマホからは、表示される `Network:` のURLでアクセスできます。

Supabase を用意する前に画面だけ試したい場合はデモモード（データはそのブラウザ内のみ・共有不可）：

```bash
npm run dev:demo
```

### 3-6. テスト

```bash
npm test
```

日付計算・モードA/Bの選択ロジック・集計・候補比較のユニットテストを実行します。

---

## 4. インターネットへの公開

ビルド結果は静的ファイル（`dist/`）なので、どの静的ホスティングでも公開できます。ハッシュルーティングのためリライト設定は不要です。

### Vercel（おすすめ）
1. このフォルダを GitHub リポジトリに push（`.env` は `.gitignore` 済みで push されません）
2. https://vercel.com → **Add New → Project** → リポジトリを選択
3. Framework Preset：**Vite**（自動検出）
4. **Environment Variables** に `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` を追加
5. **Deploy** → 発行された URL（`https://xxxx.vercel.app`）を参加者に共有

### Netlify
1. **Add new site → Import an existing project** でリポジトリを選択
2. Build command：`npm run build`、Publish directory：`dist`
3. **Site configuration → Environment variables** に同じ2つを追加して Deploy

### Cloudflare Pages / GitHub Pages
- Build command `npm run build`、出力 `dist`、環境変数は上記と同じ。
- `vite.config.js` で `base: './'` を指定済みのため、サブパス（`https://user.github.io/repo/`）でも動作します。

> 環境変数を変更したら再ビルド（再デプロイ）が必要です。

---

## 5. ディレクトリ構成

```
├── index.html
├── .env.example            環境変数のひな形
├── supabase/
│   ├── schema.sql          テーブル・RLS・RPC（初期設定用）
│   └── admin.sql           管理者向けSQL
├── src/
│   ├── config/camp.js      確定事項・期間・祝日などの設定
│   ├── lib/
│   │   ├── dates.js        タイムゾーン非依存の日付計算
│   │   ├── selection.js    モードA/Bの選択ロジック
│   │   ├── aggregate.js    集計・3日間候補の計算
│   │   ├── describe.js     回答内容の説明文
│   │   ├── api.js          データアクセス（Supabase RPC / Realtime）
│   │   ├── supabase.js     Supabase クライアント
│   │   ├── names.js        名前の正規化・同名判定
│   │   ├── deviceMemory.js この端末の回答IDの記憶
│   │   ├── errors.js       エラーメッセージ
│   │   └── demoBackend.js  デモモード用（開発専用）
│   ├── hooks/              ルーティング・データ取得（Realtime + 30秒ポーリング）
│   ├── state/DraftContext  回答中の下書き
│   ├── components/         カレンダー・ヘッダー・トーストなど
│   ├── screens/            ①〜⑨の各画面
│   └── styles/global.css   デザイン（白・淡い青・ネイビー）
└── tests/                  ユニットテスト（Vitest）
```

### カスタマイズ
- アンケート名・確定事項・活動内容：`src/config/camp.js`（ページのタイトルと共有時の表示は `index.html`）
- リンク共有時のサムネイル：`public/og-image.png`（1200×630）。トップ画面を幅1000px・高さ525pxで表示し、1.2倍で撮影したもの。
  サムネイル画像の絶対URLは Vercel 上では本番URLが自動で使われます。独自ドメインにする場合は Vercel の環境変数 `SITE_URL`（例：`https://example.com`）を設定してください。
  Discord などはプレビューをしばらくキャッシュするため、変更がすぐ反映されないことがあります。
- 色分けの閾値：`src/lib/aggregate.js` の `levelOf`
- 名前の最大文字数を変える場合は `camp.js` と `schema.sql`（`_clean_name` と CHECK 制約）の両方を変更

---

## 6. 日付とタイムゾーン
日付はすべて `"YYYY-MM-DD"` 文字列で扱い、計算は UTC 基準の通算日数で行っています（`src/lib/dates.js`）。DB は `date` 型（時刻なし）です。端末のタイムゾーンが日本以外でも日付はずれません（テストは複数タイムゾーンで確認済み）。
