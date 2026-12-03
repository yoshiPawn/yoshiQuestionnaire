import { describe, expect, it } from 'vitest';
import { aggregateByDate, bestCandidates, buildCandidates, levelOf, rankCandidates } from '../src/lib/aggregate.js';

const responses = [
  { name: 'あおい', mode: 'available', dates: ['2027-01-10', '2027-01-11', '2027-01-12'] },
  { name: 'ゆき', mode: 'unavailable', dates: ['2027-01-12'] },
  { name: 'Taro', mode: 'unavailable', dates: [] },
];

describe('集計（行ける日に統一）', () => {
  const byDate = aggregateByDate(responses);
  it('行ける日モード：3日間のみ行ける', () => {
    expect(byDate.get('2027-01-10').available).toContain('あおい');
    expect(byDate.get('2027-01-13').unavailable).toContain('あおい');
  });
  it('行けない日モード：選んだ日以外は行ける', () => {
    expect(byDate.get('2027-01-12').unavailable).toContain('ゆき');
    expect(byDate.get('2027-01-11').available).toContain('ゆき');
  });
  it('人数と割合', () => {
    const d = byDate.get('2027-01-11');
    expect(d.availableCount).toBe(3);
    expect(d.unavailableCount).toBe(0);
    expect(d.ratio).toBe(1);
    expect(byDate.get('2027-01-12').availableCount).toBe(2);
    expect(byDate.get('2027-02-01').availableCount).toBe(2);
  });
  it('回答0人', () => {
    expect(aggregateByDate([]).get('2027-01-01').ratio).toBe(null);
    expect(levelOf(null)).toBe('none');
  });
  it('色レベル', () => {
    expect(levelOf(1)).toBe('high');
    expect(levelOf(0.5)).toBe('mid');
    expect(levelOf(0.2)).toBe('low');
  });
});

describe('3日間候補', () => {
  const cands = buildCandidates(responses);
  it('開始日は1/1〜3/29の88件', () => {
    expect(cands).toHaveLength(88);
    expect(cands[0].start).toBe('2027-01-01');
    expect(cands.at(-1).end).toBe('2027-03-31');
  });
  it('3日間全参加人数', () => {
    const c = cands.find((c) => c.start === '2027-01-10');
    expect(c.counts).toEqual([3, 3, 2]);
    expect(c.fullCount).toBe(2);
    expect(c.totalPersonDays).toBe(8);
  });
  it('最有力候補', () => {
    const best = bestCandidates(cands);
    expect(best.map((c) => c.start)).toEqual(['2027-01-09', '2027-01-10']);
    expect(rankCandidates(cands)[0].start).toBe('2027-01-09');
  });
});
