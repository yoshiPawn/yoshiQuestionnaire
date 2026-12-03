import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import Calendar from '../components/Calendar.jsx';
import DayDetail from '../components/DayDetail.jsx';
import ResultsHeader from '../components/ResultsHeader.jsx';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { aggregateByDate, bestCandidates, buildCandidates, levelOf } from '../lib/aggregate.js';
import { formatJa } from '../lib/dates.js';
import { inPeriod } from '../lib/selection.js';
import { MODE_LABEL } from '../config/camp.js';

/** ⑧ 集計結果（公開） */
export default function Results({ data }) {
  const { responses, loading, error } = data;
  const isWide = useMediaQuery('(min-width: 960px)');
  const byDate = useMemo(() => aggregateByDate(responses), [responses]);
  const best = useMemo(() => bestCandidates(buildCandidates(responses, byDate)), [responses, byDate]);
  const [selected, setSelected] = useState(null);
  const info = selected ? byDate.get(selected) : null;

  // モバイルではボトムシート表示中に背景スクロールを止める
  useEffect(() => {
    if (!isWide && selected) {
      document.body.style.overflow = 'hidden';
      return () => (document.body.style.overflow = '');
    }
  }, [isWide, selected]);

  const getCell = (iso) => {
    if (!inPeriod(iso)) return { disabled: true, className: 'is-disabled' };
    const d = byDate.get(iso);
    const level = levelOf(d.ratio);
    return {
      className: `heat heat--${level}`,
      content: d.total ? (
        <span className="heat__count">
          {d.availableCount}
          <small>/{d.total}</small>
        </span>
      ) : (
        <span className="heat__count heat__count--none">–</span>
      ),
      label: d.total ? `行ける ${d.availableCount}人 / ${d.total}人` : '回答なし',
    };
  };

  return (
    <section className="section results">
      <h1 className="page-title">集計結果</h1>
      <p className="muted lead">どちらの回答方法も「行ける日」に統一して集計しています。日付をタップすると名前が表示されます。</p>
      <ResultsHeader {...data} onReload={data.reload} />
      {error && <div className="notice notice--error">{error}</div>}

      {best.length > 0 && (
        <a className="best-banner" href="#/candidates">
          <span className="best-banner__label">現在の有力候補</span>
          <span className="best-banner__dates">
            {best.slice(0, 2).map((c) => `${formatJa(c.start)}〜${formatJa(c.end)}`).join(' / ')}
            {best.length > 2 ? ` ほか${best.length - 2}件` : ''}
          </span>
          <span className="best-banner__meta">3日間全参加 {best[0].fullCount}人 ・ 候補比較を見る ›</span>
        </a>
      )}

      <div className="results-layout">
        <div className="card results-layout__cal">
          {loading && !responses.length ? (
            <p className="muted center">読み込み中…</p>
          ) : (
            <Calendar getCell={getCell} onSelect={(iso) => setSelected(iso === selected ? null : iso)} selectedIso={selected} />
          )}
          <HeatLegend empty={!responses.length} />
        </div>

        {isWide ? (
          <aside className="results-layout__side">
            <div className="card sticky">
              <DayDetail info={info} />
            </div>
            <Respondents responses={responses} />
          </aside>
        ) : (
          <>
            <Respondents responses={responses} />
            {info &&
              createPortal(
              <div className="sheet" role="dialog" aria-modal="true" aria-label={`${formatJa(info.date)}の詳細`}>
                <div className="sheet__backdrop" onClick={() => setSelected(null)} />
                <div className="sheet__panel">
                  <div className="sheet__grip" />
                  <DayDetail info={info} onClose={() => setSelected(null)} />
                </div>
              </div>,
                document.body,
              )}
          </>
        )}
      </div>
    </section>
  );
}

function HeatLegend({ empty }) {
  return (
    <div className="legend">
      <span className="legend__item">
        <i className="swatch heat--high" />
        多い（7割以上）
      </span>
      <span className="legend__item">
        <i className="swatch heat--mid" />
        半数程度（4〜7割）
      </span>
      <span className="legend__item">
        <i className="swatch heat--low" />
        少ない（4割未満）
      </span>
      <span className="legend__item">
        <i className="swatch heat--none" />
        回答なし
      </span>
      {empty && <p className="muted small">まだ回答がありません。回答が集まると色が付きます。</p>}
    </div>
  );
}

function Respondents({ responses }) {
  if (!responses.length) return null;
  const sorted = [...responses].sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1));
  return (
    <details className="card respondents">
      <summary>
        回答者一覧（{responses.length}人）
      </summary>
      <ul>
        {sorted.map((r) => (
          <li key={r.id}>
            <span className="respondents__name">{r.name}</span>
            <span className={`mode-pill mode-pill--${r.mode} mode-pill--sm`}>{r.mode === 'available' ? '行ける日' : '行けない日'}</span>
            <span className="muted small" title={MODE_LABEL[r.mode]}>
              {new Date(r.updated_at).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
