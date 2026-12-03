import { useState } from 'react';
import { HOLIDAYS, MONTHS } from '../config/camp.js';
import { WEEKDAY_LABELS, dayOfWeek, daysInMonth, formatJa, parseISO, toISO } from '../lib/dates.js';

/**
 * 1〜3月カレンダー（月切り替え / 3か月一覧）
 *
 * props:
 *   getCell(iso) → { className?, content?, label?, disabled? }  日付ごとの見た目
 *   onSelect(iso)                                               タップ時
 *   initialMonth  1〜3
 *   selectedIso   強調表示する日（詳細表示中など）
 */
export default function Calendar({ getCell, onSelect, initialMonth = 1, selectedIso, compactAll = false }) {
  const [view, setView] = useState('month');
  const [month, setMonth] = useState(initialMonth);
  const shown = view === 'all' ? MONTHS : MONTHS.filter((mm) => mm.m === month);

  return (
    <div className="calendar">
      <div className="calendar__toolbar">
        <div className="segmented" role="tablist" aria-label="表示する月">
          {MONTHS.map(({ m }) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={view === 'month' && month === m}
              className={view === 'month' && month === m ? 'is-active' : ''}
              onClick={() => {
                setView('month');
                setMonth(m);
              }}
            >
              {m}月
            </button>
          ))}
          <button
            type="button"
            role="tab"
            aria-selected={view === 'all'}
            className={view === 'all' ? 'is-active' : ''}
            onClick={() => setView('all')}
          >
            一覧
          </button>
        </div>
      </div>

      <div className={`calendar__months ${view === 'all' ? 'is-all' : ''} ${compactAll ? 'is-compact' : ''}`}>
        {shown.map(({ y, m }) => (
          <MonthGrid key={m} y={y} m={m} getCell={getCell} onSelect={onSelect} selectedIso={selectedIso} />
        ))}
      </div>

      {view === 'month' && (
        <div className="calendar__pager">
          <button type="button" className="btn btn--ghost btn--sm" disabled={month === 1} onClick={() => setMonth(month - 1)}>
            ‹ {month - 1 >= 1 ? `${month - 1}月` : ''}
          </button>
          <button type="button" className="btn btn--ghost btn--sm" disabled={month === 3} onClick={() => setMonth(month + 1)}>
            {month + 1 <= 3 ? `${month + 1}月` : ''} ›
          </button>
        </div>
      )}
    </div>
  );
}

function MonthGrid({ y, m, getCell, onSelect, selectedIso }) {
  const first = toISO(y, m, 1);
  const lead = dayOfWeek(first);
  const total = daysInMonth(y, m);
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(<div key={`b${i}`} className="day day--blank" aria-hidden="true" />);
  for (let d = 1; d <= total; d++) {
    const iso = toISO(y, m, d);
    const cell = getCell(iso) || {};
    const dow = dayOfWeek(iso);
    const holiday = HOLIDAYS[iso];
    const classes = [
      'day',
      dow === 0 || holiday ? 'is-sun' : '',
      dow === 6 ? 'is-sat' : '',
      selectedIso === iso ? 'is-focused' : '',
      cell.className || '',
    ].join(' ');
    cells.push(
      <button
        key={iso}
        type="button"
        className={classes}
        disabled={cell.disabled}
        aria-label={`${formatJa(iso)}${holiday ? ` ${holiday}` : ''} ${cell.label || ''}`}
        aria-pressed={cell.pressed}
        data-date={iso}
        onClick={() => onSelect?.(iso)}
      >
        <span className="day__num">{parseISO(iso).d}</span>
        {cell.content}
      </button>,
    );
  }
  return (
    <section className="month" aria-label={`${y}年${m}月`}>
      <h3 className="month__title">
        {y}年 <strong>{m}月</strong>
      </h3>
      <div className="month__grid">
        {WEEKDAY_LABELS.map((w, i) => (
          <div key={w} className={`month__dow ${i === 0 ? 'is-sun' : ''} ${i === 6 ? 'is-sat' : ''}`}>
            {w}
          </div>
        ))}
        {cells}
      </div>
    </section>
  );
}
