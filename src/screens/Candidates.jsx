import { useMemo, useState } from 'react';
import ResultsHeader from '../components/ResultsHeader.jsx';
import { bestCandidates, buildCandidates, levelOf, rankCandidates } from '../lib/aggregate.js';
import { formatJa, formatShort, dayOfWeek, WEEKDAY_LABELS } from '../lib/dates.js';
import { HOLIDAYS } from '../config/camp.js';

const PAGE = 10;

/** ⑨ 3日間の合宿候補比較 */
export default function Candidates({ data }) {
  const { responses, error } = data;
  const [sort, setSort] = useState('rank');
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState(null);

  const candidates = useMemo(() => buildCandidates(responses), [responses]);
  const best = useMemo(() => new Set(bestCandidates(candidates).map((c) => c.start)), [candidates]);
  const list = sort === 'rank' ? rankCandidates(candidates) : candidates;
  const visible = showAll ? list : list.slice(0, PAGE);
  const total = responses.length;
  const rankOf = useMemo(() => {
    // 同率は同順位
    const map = new Map();
    let rank = 0;
    let prev = null;
    rankCandidates(candidates).forEach((c, i) => {
      const key = `${c.fullCount}-${c.totalPersonDays}`;
      if (key !== prev) rank = i + 1;
      prev = key;
      map.set(c.start, rank);
    });
    return map;
  }, [candidates]);

  return (
    <section className="section candidates">
      <h1 className="page-title">3日間の合宿候補比較</h1>
      <p className="muted lead">
        2027年1月1日〜3月29日を開始日とする二泊三日の全{candidates.length}候補を比較します。
        <strong>3日間すべて参加できる人数</strong>を最重視し、同数なら延べ参加可能人数の多い順に並べています。
      </p>
      <div className="notice notice--info">これは比較用の候補一覧です。日程は自動では確定しません。</div>
      <ResultsHeader {...data} onReload={data.reload} />
      {error && <div className="notice notice--error">{error}</div>}

      {total === 0 ? (
        <div className="card center">
          <p className="muted">まだ回答がありません。回答が集まると候補が比較できます。</p>
          <a className="btn btn--primary" href="#/">
            回答する
          </a>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <div className="segmented" role="tablist" aria-label="並び順">
              <button type="button" className={sort === 'rank' ? 'is-active' : ''} aria-selected={sort === 'rank'} onClick={() => setSort('rank')}>
                参加人数順
              </button>
              <button type="button" className={sort === 'date' ? 'is-active' : ''} aria-selected={sort === 'date'} onClick={() => setSort('date')}>
                日付順
              </button>
            </div>
          </div>

          <ol className="cand-list">
            {visible.map((c) => (
              <CandidateRow
                key={c.start}
                c={c}
                total={total}
                rank={rankOf.get(c.start)}
                isBest={best.has(c.start)}
                open={open === c.start}
                onToggle={() => setOpen(open === c.start ? null : c.start)}
              />
            ))}
          </ol>
          {list.length > PAGE && (
            <button type="button" className="btn btn--secondary btn--block" onClick={() => setShowAll(!showAll)}>
              {showAll ? '上位10件だけ表示' : `すべての候補を表示（${list.length}件）`}
            </button>
          )}
        </>
      )}
    </section>
  );
}

function DayLabel({ iso }) {
  const dow = dayOfWeek(iso);
  const cls = dow === 0 || HOLIDAYS[iso] ? 'is-sun' : dow === 6 ? 'is-sat' : '';
  return (
    <span className={`dlabel ${cls}`}>
      {formatShort(iso)}
      <small>({WEEKDAY_LABELS[dow]})</small>
    </span>
  );
}

function CandidateRow({ c, total, rank, isBest, open, onToggle }) {
  const fullRatio = c.fullCount / total;
  return (
    <li className={`cand ${isBest ? 'is-best' : ''} ${open ? 'is-open' : ''}`}>
      <button type="button" className="cand__main" onClick={onToggle} aria-expanded={open}>
        <span className="cand__rank">{isBest ? '★' : rank}</span>
        <span className="cand__dates">
          {isBest && <span className="cand__badge">最有力候補</span>}
          <span className="cand__range">
            <DayLabel iso={c.start} /> 〜 <DayLabel iso={c.end} />
          </span>
          <span className="cand__days">
            {c.days.map((d, i) => (
              <span key={d} className={`cand__day heat--${levelOf(c.counts[i] / total)}`} title={formatJa(d)}>
                <small>{i + 1}日目</small>
                {c.counts[i]}人
              </span>
            ))}
          </span>
        </span>
        <span className={`cand__full heat-text--${levelOf(fullRatio)}`}>
          <small>3日間全参加</small>
          <strong>{c.fullCount}</strong>
          <small>/{total}人</small>
          <span className="cand__sum">延べ {c.totalPersonDays}人</span>
        </span>
      </button>
      {open && (
        <div className="cand__detail">
          <div className="namelist namelist--ok">
            <p className="namelist__title">3日間すべて参加できる（{c.fullMembers.length}人）</p>
            {c.fullMembers.length ? (
              <ul>
                {c.fullMembers.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            ) : (
              <p className="muted small">なし</p>
            )}
          </div>
          <div className="namelist namelist--ng">
            <p className="namelist__title">一部・全く参加できない（{c.partialMembers.length}人）</p>
            {c.partialMembers.length ? (
              <ul>
                {c.partialMembers.map((p) => (
                  <li key={p.name}>
                    {p.name} <small className="muted">（{p.days}/3日）</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small">なし</p>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
