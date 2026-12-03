/**
 * 集計ロジック
 * 2種類の回答モードを、すべて「行ける日」に統一して集計する。
 *   - 行ける日モード  : 選択した3日間 = 行ける / それ以外 = 行けない
 *   - 行けない日モード: 選択した日 = 行けない / それ以外 = 行ける
 */
import { addDays, rangeDays } from './dates.js';
import { LAST_START, MODE, PERIOD_END, PERIOD_START, TRIP_LENGTH } from '../config/camp.js';

/** 回答1件を「行ける日の Set」に変換 */
export function availableSet(response, allDays = rangeDays(PERIOD_START, PERIOD_END)) {
  const marked = new Set(response.dates || []);
  if (response.mode === MODE.AVAILABLE) {
    return new Set(allDays.filter((d) => marked.has(d)));
  }
  return new Set(allDays.filter((d) => !marked.has(d)));
}

const byName = (a, b) => a.localeCompare(b, 'ja');

/**
 * 日付ごとの集計
 * 戻り値: Map<iso, { date, available: string[], unavailable: string[], availableCount, unavailableCount, total, ratio }>
 */
export function aggregateByDate(responses) {
  const allDays = rangeDays(PERIOD_START, PERIOD_END);
  const sets = responses.map((r) => ({ name: r.name, set: availableSet(r, allDays) }));
  const total = responses.length;
  const result = new Map();
  for (const date of allDays) {
    const available = [];
    const unavailable = [];
    for (const { name, set } of sets) (set.has(date) ? available : unavailable).push(name);
    available.sort(byName);
    unavailable.sort(byName);
    result.set(date, {
      date,
      available,
      unavailable,
      availableCount: available.length,
      unavailableCount: unavailable.length,
      total,
      ratio: total === 0 ? null : available.length / total,
    });
  }
  return result;
}

/** 割合 → 色レベル */
export function levelOf(ratio) {
  if (ratio === null || ratio === undefined) return 'none';
  if (ratio >= 0.7) return 'high';
  if (ratio >= 0.4) return 'mid';
  return 'low';
}

/**
 * 3日間の合宿候補（開始日 1/1〜3/29）
 * 戻り値: 候補配列（日付順）
 */
export function buildCandidates(responses, byDate = aggregateByDate(responses)) {
  const allDays = rangeDays(PERIOD_START, PERIOD_END);
  const sets = responses.map((r) => ({ name: r.name, set: availableSet(r, allDays) }));
  const candidates = [];
  for (const start of rangeDays(PERIOD_START, LAST_START)) {
    const days = Array.from({ length: TRIP_LENGTH }, (_, i) => addDays(start, i));
    const counts = days.map((d) => byDate.get(d).availableCount);
    const fullMembers = sets.filter(({ set }) => days.every((d) => set.has(d))).map((s) => s.name).sort(byName);
    const partialMembers = sets
      .filter(({ set }) => !days.every((d) => set.has(d)))
      .map(({ name, set }) => ({ name, days: days.filter((d) => set.has(d)).length }))
      .sort((a, b) => b.days - a.days || byName(a.name, b.name));
    candidates.push({
      start,
      end: days[days.length - 1],
      days,
      counts,
      fullCount: fullMembers.length,
      totalPersonDays: counts.reduce((a, b) => a + b, 0),
      fullMembers,
      partialMembers,
    });
  }
  return candidates;
}

/** 並び替え：3日間全参加人数 → 延べ人数 → 日付 */
export function rankCandidates(candidates) {
  return [...candidates].sort(
    (a, b) => b.fullCount - a.fullCount || b.totalPersonDays - a.totalPersonDays || (a.start < b.start ? -1 : 1),
  );
}

/** 最有力候補（全参加人数・延べ人数が最大のもの。同率は全て） */
export function bestCandidates(candidates) {
  if (!candidates.length) return [];
  const ranked = rankCandidates(candidates);
  const top = ranked[0];
  if (top.fullCount === 0 && top.totalPersonDays === 0) return [];
  return ranked.filter((c) => c.fullCount === top.fullCount && c.totalPersonDays === top.totalPersonDays);
}
