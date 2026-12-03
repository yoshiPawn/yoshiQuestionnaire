import { describe, expect, it } from 'vitest';
import { addDays, dayOfWeek, diffDays, groupRanges, isValidISO, rangeDays } from '../src/lib/dates.js';

describe('dates', () => {
  it('月・年をまたいで加算できる', () => {
    expect(addDays('2027-01-31', 1)).toBe('2027-02-01');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01'); // 2027年はうるう年ではない
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
  it('曜日', () => {
    expect(dayOfWeek('2027-01-01')).toBe(5); // 金曜
    expect(dayOfWeek('2027-01-10')).toBe(0); // 日曜
    expect(dayOfWeek('2027-03-31')).toBe(3); // 水曜
  });
  it('差分と範囲', () => {
    expect(diffDays('2027-01-30', '2027-02-02')).toBe(3);
    expect(rangeDays('2027-01-01', '2027-03-31')).toHaveLength(90);
  });
  it('実在しない日付を弾く', () => {
    expect(isValidISO('2027-02-29')).toBe(false);
    expect(isValidISO('2027-02-28')).toBe(true);
    expect(isValidISO('2027-1-1')).toBe(false);
  });
  it('連続区間にまとめる', () => {
    expect(groupRanges(['2027-02-01', '2027-01-31', '2027-02-05'])).toEqual([
      ['2027-01-31', '2027-02-01'],
      ['2027-02-05', '2027-02-05'],
    ]);
  });
});

describe('タイムゾーン非依存', () => {
  it('TZ 環境変数に関わらず同じ結果', () => {
    // vitest 実行時に TZ=Pacific/Kiritimati / America/Los_Angeles でも検証（package.json の test:tz 参照）
    expect(addDays('2027-01-10', 2)).toBe('2027-01-12');
    expect(dayOfWeek('2027-01-10')).toBe(0);
  });
});
