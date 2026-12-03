/** ⑫ 回答者数・進捗表示（結果画面・候補比較画面の上部） */
export default function ResultsHeader({ responses, settings, fetchedAt, loading, onReload }) {
  const answered = responses.length;
  const expected = settings?.expected_total;
  const pending = expected ? Math.max(expected - answered, 0) : null;
  const lastUpdated = responses.reduce((max, r) => (r.updated_at > max ? r.updated_at : max), '');
  const fmt = (d) =>
    new Date(d).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="stats">
      <div className="stat stat--main">
        <p className="stat__label">回答済み</p>
        <p className="stat__value">
          {answered}
          <small>人</small>
          {expected ? <span className="stat__of"> / {expected}人</span> : null}
        </p>
        {expected ? (
          <div className="progress" aria-label={`回答率 ${Math.round((answered / expected) * 100)}%`}>
            <span style={{ width: `${Math.min(100, (answered / expected) * 100)}%` }} />
          </div>
        ) : null}
      </div>
      {pending !== null && (
        <div className="stat">
          <p className="stat__label">未回答</p>
          <p className="stat__value">
            {pending}
            <small>人</small>
          </p>
        </div>
      )}
      <div className="stat">
        <p className="stat__label">最終更新</p>
        <p className="stat__value stat__value--sm">{lastUpdated ? fmt(lastUpdated) : '—'}</p>
        <button type="button" className="link-button small" onClick={onReload} disabled={loading}>
          {loading ? '更新中…' : `↻ 再読み込み${fetchedAt ? `（${fetchedAt.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}）` : ''}`}
        </button>
      </div>
    </div>
  );
}
