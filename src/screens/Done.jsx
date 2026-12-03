import { DONE_KEY } from './Confirm.jsx';

/** ⑥ 回答完了 */
export default function Done() {
  let done = null;
  try {
    done = JSON.parse(sessionStorage.getItem(DONE_KEY));
  } catch {
    /* noop */
  }

  if (!done) {
    return (
      <section className="section narrow card center">
        <p>表示できる回答完了情報がありません。</p>
        <a className="btn btn--primary" href="#/">
          トップへ
        </a>
      </section>
    );
  }

  return (
    <section className="section narrow">
      <div className="done card">
        <div className="done__check" aria-hidden="true">
          <svg viewBox="0 0 52 52">
            <circle cx="26" cy="26" r="24" />
            <path d="M15 27l7 7 15-16" />
          </svg>
        </div>
        <h2 className="done__title">{done.isEdit ? '回答を更新しました' : '回答を保存しました'}</h2>
        <p className="muted">{done.name} さん、ご協力ありがとうございます！集計結果にすぐ反映されます。</p>
        <div className="notice notice--info done__howto">
          回答を変更したくなったら、上のメニュー「回答する」→「回答を編集する」から、名簿で自分の名前を選ぶだけで編集できます。
        </div>
        <div className="stack-buttons">
          <a className="btn btn--primary btn--lg btn--block" href="#/results">
            みんなの集計結果を見る
          </a>
          <a className="btn btn--secondary btn--block" href="#/candidates">
            3日間の候補を比較する
          </a>
          <a className="btn btn--ghost btn--block" href={`#/edit/${done.id}`}>
            自分の回答を確認・編集する
          </a>
        </div>
      </div>
    </section>
  );
}
