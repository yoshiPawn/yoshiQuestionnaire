import { useEffect, useMemo } from 'react';
import Calendar from '../components/Calendar.jsx';
import StepIndicator from '../components/StepIndicator.jsx';
import { useToast } from '../components/Toast.jsx';
import { MODE, MODE_LABEL } from '../config/camp.js';
import { navigate } from '../hooks/useHashRoute.js';
import { formatJa, formatRange, parseISO } from '../lib/dates.js';
import { describeAnswer } from '../lib/describe.js';
import { messageFor } from '../lib/errors.js';
import { canStartTrip, fillUnavailable, inPeriod, tapAvailable, tapUnavailable, tripDays, tripDaysAll } from '../lib/selection.js';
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

  const starts = draft.starts || [];
  const trip = useMemo(() => new Set(tripDaysAll(draft.starts)), [draft.starts]);
  const startSet = useMemo(() => new Set(draft.starts), [draft.starts]);
  const fill = useMemo(() => fillUnavailable(draft.picked), [draft.picked]);
  const pickedSet = useMemo(() => new Set(draft.picked), [draft.picked]);
  const filledSet = useMemo(() => new Set(fill.filled), [fill]);
  const summary = describeAnswer(draft.mode, draft);

  const getCell = (iso) => {
    if (!inPeriod(iso)) return { disabled: true, className: 'is-disabled' };
    if (isA) {
      if (startSet.has(iso)) {
        return {
          className: 'is-going is-range-start',
          content: <span className="day__tag">開始</span>,
          label: '開始日（行ける日）。もう一度タップでこの3日間を解除',
          pressed: true,
        };
      }
      if (trip.has(iso)) {
        return { className: 'is-going', content: <span className="day__tag">✓</span>, label: '行ける日', pressed: true };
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
      const { starts: next, error, action } = tapAvailable(starts, iso);
      if (error) return toast(messageFor(error), 'error');
      update({ starts: next });
      const days = tripDays(iso);
      const range = `${formatJa(days[0])}〜${formatJa(days[2])}`;
      toast(action === 'removed' ? `${range}を解除しました` : `${range}を追加しました`);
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
    const first = isA ? starts[0] : fill.dates[0];
    return first ? parseISO(first).m : 1;
  })();

  const clear = () => update(isA ? { starts: [] } : { picked: [] });
  const hasSelection = isA ? starts.length > 0 : draft.picked.length > 0;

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
            {isA ? (starts.length ? `行ける日 ${trip.size}日` : '未選択') : `行けない日 ${fill.dates.length}日`}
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
      <li>行ける期間がほかにもあれば、続けて別の日をタップすると<strong>3日間を追加</strong>できます（何回でも可）。</li>
      <li>「開始」と表示された日をもう一度タップすると、その3日間を解除します。</li>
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
            行ける日（「開始」は各3日間の1日目）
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
