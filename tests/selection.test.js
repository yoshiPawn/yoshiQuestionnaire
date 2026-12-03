import { describe, expect, it } from 'vitest';
import { canStartTrip, fillUnavailable, normalizeAnswer, tapAvailable, tapUnavailable, tripDays, tripDaysAll } from '../src/lib/selection.js';

describe('モードA：行ける日', () => {
  it('1日選ぶと3日間が選択される', () => {
    expect(tripDays('2027-01-10')).toEqual(['2027-01-10', '2027-01-11', '2027-01-12']);
  });
  it('月をまたぐ', () => {
    expect(tripDays('2027-01-30')).toEqual(['2027-01-30', '2027-01-31', '2027-02-01']);
    expect(tripDays('2027-02-27')).toEqual(['2027-02-27', '2027-02-28', '2027-03-01']);
  });
  it('複数の3日間を追加・解除できる', () => {
    let s = tapAvailable([], '2027-01-10').starts;
    s = tapAvailable(s, '2027-01-20').starts;
    expect(s).toEqual(['2027-01-10', '2027-01-20']);
    expect(tripDaysAll(s)).toEqual(['2027-01-10', '2027-01-11', '2027-01-12', '2027-01-20', '2027-01-21', '2027-01-22']);
    const r = tapAvailable(s, '2027-01-10'); // 開始日を再タップで解除
    expect(r.action).toBe('removed');
    expect(r.starts).toEqual(['2027-01-20']);
  });
  it('3日間の途中から追加すると範囲が延びる（重なりはまとめる）', () => {
    const s = tapAvailable(['2027-01-10'], '2027-01-12').starts;
    expect(tripDaysAll(s)).toEqual(['2027-01-10', '2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14']);
    expect(tripDaysAll(['2027-01-30', '2027-02-27'])).toEqual(['2027-01-30', '2027-01-31', '2027-02-01', '2027-02-27', '2027-02-28', '2027-03-01']);
  });
  it('期間外・3/30以降は開始日にできない', () => {
    expect(canStartTrip('2027-03-29')).toBe(true);
    expect(canStartTrip('2027-03-30')).toBe(false);
    expect(tapAvailable([], '2027-03-30').error).toBe('START_TOO_LATE');
    expect(tapAvailable([], '2026-12-31').error).toBe('OUT_OF_PERIOD');
    expect(tapAvailable([], '2027-04-01').error).toBe('OUT_OF_PERIOD');
  });
});

describe('モードB：行けない日', () => {
  it('間が1日 → 間を補完', () => {
    expect(fillUnavailable(['2027-01-10', '2027-01-12'])).toEqual({
      dates: ['2027-01-10', '2027-01-11', '2027-01-12'],
      filled: ['2027-01-11'],
    });
  });
  it('間が2日 → 2日とも補完', () => {
    expect(fillUnavailable(['2027-01-10', '2027-01-13']).filled).toEqual(['2027-01-11', '2027-01-12']);
  });
  it('間が3日 → 補完しない', () => {
    expect(fillUnavailable(['2027-01-10', '2027-01-14']).filled).toEqual([]);
  });
  it('月をまたいで補完', () => {
    expect(fillUnavailable(['2027-01-31', '2027-02-02']).filled).toEqual(['2027-02-01']);
    expect(fillUnavailable(['2027-02-28', '2027-03-02']).filled).toEqual(['2027-03-01']);
    expect(fillUnavailable(['2027-01-30', '2027-02-02']).filled).toEqual(['2027-01-31', '2027-02-01']);
  });
  it('選択変更で再計算', () => {
    let p = tapUnavailable([], '2027-01-10').picked;
    p = tapUnavailable(p, '2027-01-12').picked;
    expect(fillUnavailable(p).filled).toEqual(['2027-01-11']);
    expect(tapUnavailable(p, '2027-01-11').error).toBe('AUTO_FILLED');
    p = tapUnavailable(p, '2027-01-12').picked; // 解除
    expect(fillUnavailable(p).dates).toEqual(['2027-01-10']);
  });
  it('複数区間の連鎖', () => {
    expect(fillUnavailable(['2027-01-01', '2027-01-03', '2027-01-06', '2027-01-10']).dates).toEqual([
      '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-10',
    ]);
  });
});

describe('normalizeAnswer', () => {
  it('モードAは開始日1つ以上', () => {
    expect(() => normalizeAnswer('available', [])).toThrow('NEED_ONE_START');
    expect(normalizeAnswer('available', ['2027-01-01', '2027-01-05']).dates).toHaveLength(6);
    expect(() => normalizeAnswer('available', ['2027-01-01', '2027-03-30'])).toThrow('START_TOO_LATE');
    expect(normalizeAnswer('available', ['2027-03-29']).dates).toEqual(['2027-03-29', '2027-03-30', '2027-03-31']);
  });
  it('モードBは0件も可（全日程OK）', () => {
    expect(normalizeAnswer('unavailable', []).dates).toEqual([]);
  });
  it('期間外は拒否', () => {
    expect(() => normalizeAnswer('unavailable', ['2027-04-01'])).toThrow('OUT_OF_PERIOD');
  });
});
