import { HOLIDAYS } from '../config/camp.js';
import { formatJa } from '../lib/dates.js';

/** 日付の詳細（行ける人・行けない人） */
export default function DayDetail({ info, onClose }) {
  if (!info) {
    return (
      <div className="day-detail day-detail--empty">
        <p className="muted">カレンダーの日付をタップすると、その日に行ける人・行けない人が表示されます。</p>
      </div>
    );
  }
  return (
    <div className="day-detail">
      <div className="day-detail__head">
        <h3 className="day-detail__date">
          {formatJa(info.date, { year: true })}
          {HOLIDAYS[info.date] && <span className="holiday-tag">{HOLIDAYS[info.date]}</span>}
        </h3>
        {onClose && (
          <button type="button" className="icon-button" onClick={onClose} aria-label="閉じる">
            ×
          </button>
        )}
      </div>
      {info.total === 0 ? (
        <p className="muted">まだ回答がありません。</p>
      ) : (
        <div className="day-detail__cols">
          <NameList title="行ける" tone="ok" names={info.available} total={info.total} />
          <NameList title="行けない" tone="ng" names={info.unavailable} total={info.total} />
        </div>
      )}
    </div>
  );
}

function NameList({ title, tone, names, total }) {
  return (
    <div className={`namelist namelist--${tone}`}>
      <p className="namelist__title">
        {title}
        <span className="namelist__count">
          {names.length}
          <small>/{total}人</small>
        </span>
      </p>
      {names.length ? (
        <ul>
          {names.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      ) : (
        <p className="muted small">なし</p>
      )}
    </div>
  );
}
