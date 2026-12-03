/**
 * 日付ユーティリティ
 *
 * タイムゾーンによるずれを防ぐため、日付は常に "YYYY-MM-DD" 形式の文字列で扱い、
 * 計算は UTC 基準のエポック日数（1970-01-01 からの日数）で行う。
 * new Date('2027-01-10') のようなローカル時刻依存の生成は使わない。
 */

const MS_PER_DAY = 86400000;

/** "YYYY-MM-DD" → {y, m, d}（m は 1〜12） */
export function parseISO(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) throw new Error(`Invalid date string: ${iso}`);
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

/** 年月日 → "YYYY-MM-DD" */
export function toISO(y, m, d) {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** "YYYY-MM-DD" → エポック日数（UTC） */
export function toDayNumber(iso) {
  const { y, m, d } = parseISO(iso);
  return Math.round(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

/** エポック日数 → "YYYY-MM-DD" */
export function fromDayNumber(n) {
  const date = new Date(n * MS_PER_DAY);
  return toISO(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

/** 日付に n 日加算（月・年またぎも正しく処理） */
export function addDays(iso, n) {
  return fromDayNumber(toDayNumber(iso) + n);
}

/** b - a の日数差 */
export function diffDays(a, b) {
  return toDayNumber(b) - toDayNumber(a);
}

/** 有効な実在日付か（2027-02-30 などを弾く） */
export function isValidISO(iso) {
  try {
    const { y, m, d } = parseISO(iso);
    return fromDayNumber(toDayNumber(iso)) === toISO(y, m, d);
  } catch {
    return false;
  }
}

/** 曜日（0=日〜6=土） */
export function dayOfWeek(iso) {
  // 1970-01-01 は木曜日(4)
  return (((toDayNumber(iso) + 4) % 7) + 7) % 7;
}

/** 月の日数 */
export function daysInMonth(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** start〜end（両端含む）の日付配列 */
export function rangeDays(start, end) {
  const out = [];
  for (let n = toDayNumber(start); n <= toDayNumber(end); n++) out.push(fromDayNumber(n));
  return out;
}

export function sortISO(dates) {
  return [...dates].sort();
}

const WEEKDAYS_JA = ['日', '月', '火', '水', '木', '金', '土'];
export const WEEKDAY_LABELS = WEEKDAYS_JA;

/** "1月10日(日)" */
export function formatJa(iso, { weekday = true, year = false } = {}) {
  const { y, m, d } = parseISO(iso);
  const base = `${year ? `${y}年` : ''}${m}月${d}日`;
  return weekday ? `${base}(${WEEKDAYS_JA[dayOfWeek(iso)]})` : base;
}

/** "1/10" */
export function formatShort(iso) {
  const { m, d } = parseISO(iso);
  return `${m}/${d}`;
}

/**
 * 日付配列を連続区間にまとめる。
 * ["2027-01-10","2027-01-11","2027-01-15"] → [["2027-01-10","2027-01-11"],["2027-01-15","2027-01-15"]]
 */
export function groupRanges(dates) {
  const sorted = sortISO(new Set(dates));
  const ranges = [];
  for (const iso of sorted) {
    const last = ranges[ranges.length - 1];
    if (last && diffDays(last[1], iso) === 1) last[1] = iso;
    else ranges.push([iso, iso]);
  }
  return ranges;
}

/** 区間表示 "1月10日(日)〜1月12日(火)" */
export function formatRange([a, b]) {
  return a === b ? formatJa(a) : `${formatJa(a)}〜${formatJa(b)}`;
}
