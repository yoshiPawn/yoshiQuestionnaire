import { useEffect, useMemo } from 'react';
import Calendar from '../components/Calendar.jsx';
import StepIndicator from '../components/StepIndicator.jsx';
import { useToast } from '../components/Toast.jsx';
import { MODE, MODE_LABEL } from '../config/camp.js';
import { navigate } from '../hooks/useHashRoute.js';
import { formatJa, formatRange, parseISO } from '../lib/dates.js';
import { describeAnswer } from '../lib/describe.js';
import { messageFor } from '../lib/errors.js';
import { canStartTrip, fillUnavailable, inPeriod, tapAvailable, tapUnavailable, tripDays } from '../lib/selection.js';
import { useDraft } from '../state/DraftContext.jsx';

/** ④ 日程回答カレンダー */
export default function CalendarScreen() {
  const { draft, update } = useDraft();
  const toast = useToast();
  const isA = draft.mode === MODE.AVAILABLE;

  useEffect(() => {
    if (!draft.name) navigate('/', { replace: true });
    else if (!draft.mode) navigate('/mode', { replace: true });
  }, [draft.name, draft.mode]);

  const trip = useMemo(() => new Set(tripDays(draft.start)), [draft.start]);
  const fill = useMemo(() => fillUnavailable(draft.picked), [draft.picked]);
  const pickedSet = useMemo(() => new Set(draft.picked), [draft.picked]);
  const filledSet = useMemo(() => new Set(fill.filled), [fill]);
  const summary = describeAnswer(draft.mode, draft);

  const getCell = (iso) => {
    if (!inPeriod(iso)) return { disabled: true, className: 'is-disabled' };
    if (isA) {
      if (trip.has(iso)) {
        const idx = tripDays(draft.start).indexOf(iso);
        return {
          className: `is-going ${idx === 0 ? 'is-range-start' : ''} ${idx === 2 ? 'is-range-end' : ''}`,
          content: <span className="day__tag">{idx + 1}日目</span>,
          label: `${idx + 1}日目（行ける日）`,
          pressed: true,
        };
      }
      if (!canStartTrip(iso)) return { className: 'is-nostart', label: '開始日には選べません' };
      return { label: '未選択' };
    }
    if (pickedSet.has(iso)) return { className: 'is-ng', content: <span className="day__tag">×</span>, label: '行けない日', pressed: true };
    if (filledSet.has(iso))
      return { className: 'is-ng is-auto', content: <span className="day__tag">自動</span>, label: '自動補完された行けない日', pressed: true };
    return { label: '行ける日' };
  };

  const onSelect = (iso) => {
    if (isA) {
      const { start, error } = tapAvailable(draft.start, iso);
      if (error) return toast(messageFor(error), 'error');
      update({ start });
      if (start) {
        const days = tripDays(start);
        toast(`${formatJa(days[0])}〜${formatJa(days[2])}を選びました`);
      }
    } else {
      const { picked, error } = tapUnavailable(draft.picked, iso);
      if (error === 'AUTO_FILLED')
        return toast('この日は自動で補完された日です。前後の行けない日を解除すると外れます。', 'info');
      if (error) return toast(messageFor(error), 'error');
      const before = fill.filled.length;
      const after = fillUnavailable(picked).filled.length;
      update({ picked });
      if (after > before) toast('間に3日間の空きがないため、間の日も行けない日にしました');
    }
  };

  const initialMonth = (() => {
    const first = isA ? draft.start : fill.dates[0];
    return first ? parseISO(first).m : 1;
  })();

  const clear = () => update(isA ? { start: null } : { picked: [] });
  const hasSelection = isA ? !!draft.start : draft.picked.length > 0;

  return (
    <section className="section calendar-screen">
      <StepIndicator current={3} editing={!!draft.editId} />

      <div className="notice notice--alert" role="note">
        <span className="notice__icon" aria-hidden="true">
          ⚠️
        </span>
        <p>少しでも行けない可能性がある日はさけて登録してください。</p>
      </div>

      <div className="calendar-layout">
        <div className="calendar-layout__main card">
          <div className="mode-head">
            <span className={`mode-pill mode-pill--${draft.mode}`}>{MODE_LABEL[draft.mode]}</span>
            <a href="#/mode" className="link-button small">
              回答方法を変更
            </a>
          </div>
          <HowTo isA={isA} />
          <Calendar key={draft.mode} getCell={getCell} onSelect={onSelect} initialMonth={initialMonth} />
          <Legend isA={isA} />
        </div>

        <aside className="calendar-layout__side">
          <div className="card selection-summary" aria-live="polite">
            <p className="card__eyebrow">現在の選択</p>
            {summary.ranges.length ? (
              <ul className="range-list">
                {summary.ranges.map((r) => (
                  <li key={r[0]} className={isA ? 'is-ok' : 'is-ng'}>
                    {formatRange(r)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">{isA ? '開始日をタップしてください' : '行けない日がない場合は、このまま確認へ進めます'}</p>
            )}
            {hasSelection && (
              <button type="button" className="link-button small" onClick={clear}>
                選択をすべて解除
              </button>
            )}
          </div>
        </aside>
      </div>

      <div className="action-bar">
        <div className="action-bar__inner">
          <a className="btn btn--ghost" href="#/mode">
            ‹ 戻る
          </a>
          <div className="action-bar__status">
            {isA ? (draft.start ? '3日間 選択中' : '未選択') : `行けない日 ${fill.dates.length}日`}
          </div>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!summary.ready}
            onClick={() => navigate('/confirm')}
          >
            確認へ進む ›
          </button>
        </div>
      </div>
    </section>
  );
}

function HowTo({ isA }) {
  return isA ? (
    <ol className="howto">
      <li>行ける3日間の<strong>1日目</strong>をタップ → 翌日・翌々日も自動で選ばれます。</li>
      <li>別の日をタップすると、その日から3日間に選び直します（選べる開始日は1つだけ）。</li>
      <li>開始日は3月29日まで（3月30日・31日は開始日にできません）。</li>
    </ol>
  ) : (
    <ol className="howto">
      <li>行けない日を<strong>すべて</strong>タップしてください（何日でも可）。もう一度タップで解除。</li>
      <li>行けない日と行けない日の間に3日間の空きがない場合は、間の日も自動で行けない日になります（例：10日と13日 → 11日・12日も）。</li>
      <li>選ばなかった日は「行ける日」として集計されます。</li>
    </ol>
  );
}

function Legend({ isA }) {
  return (
    <div className="legend">
      {isA ? (
        <>
          <span className="legend__item">
            <i className="swatch swatch--going" />
            行ける3日間
          </span>
          <span className="legend__item">
            <i className="swatch swatch--nostart" />
            開始日にできない日
          </span>
        </>
      ) : (
        <>
          <span className="legend__item">
            <i className="swatch swatch--ng" />
            行けない日
          </span>
          <span className="legend__item">
            <i className="swatch swatch--auto" />
            自動補完
          </span>
          <span className="legend__item">
            <i className="swatch swatch--blank" />
            行ける日
          </span>
        </>
      )}
    </div>
  );
}
