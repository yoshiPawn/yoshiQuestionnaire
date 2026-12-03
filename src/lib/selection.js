/**
 * 日程選択ロジック（モードA / モードB）
 * サーバー側（supabase/schema.sql の normalize_dates）と同じ規則を実装している。
 */
import { addDays, diffDays, isValidISO, sortISO } from './dates.js';
import { LAST_START, MODE, PERIOD_END, PERIOD_START, TRIP_LENGTH } from '../config/camp.js';

export function inPeriod(iso) {
  return isValidISO(iso) && iso >= PERIOD_START && iso <= PERIOD_END;
}

/** モードAで開始日にできるか（3日間が期間内に収まるか） */
export function canStartTrip(iso) {
  return inPeriod(iso) && iso <= LAST_START;
}

/** モードA：開始日から3日間 */
export function tripDays(start) {
  if (!start) return [];
  return Array.from({ length: TRIP_LENGTH }, (_, i) => addDays(start, i));
}

/**
 * モードA：日付をタップしたときの次の開始日
 * - 同じ開始日をもう一度タップ → 解除
 * - それ以外 → 新しい開始日（以前の3日間は解除）
 * 戻り値: { start, error }
 */
export function tapAvailable(currentStart, iso) {
  if (!inPeriod(iso)) return { start: currentStart, error: 'OUT_OF_PERIOD' };
  if (currentStart === iso) return { start: null, error: null };
  if (!canStartTrip(iso)) return { start: currentStart, error: 'START_TOO_LATE' };
  return { start: iso, error: null };
}

/**
 * モードB：行けない日の自動補完
 * 隣り合う「行けない日」の間に、行ける日が3日（合宿日数）続けて入らないなら、間の日も行けない日にする。
 *   1/10 と 1/12（間は1日）  → 1/11 を補完
 *   1/10 と 1/13（間は2日）  → 1/11・1/12 を補完
 *   1/10 と 1/14（間は3日）  → 補完しない
 * 戻り値: { dates: 補完後の全行けない日, filled: 自動補完された日 }
 */
export function fillUnavailable(picked) {
  const sorted = sortISO(new Set(picked.filter(inPeriod)));
  const all = new Set(sorted);
  const filled = [];
  for (let i = 1; i < sorted.length; i++) {
    const gap = diffDays(sorted[i - 1], sorted[i]);
    const freeDays = gap - 1; // 間にある日数
    if (freeDays > 0 && freeDays < TRIP_LENGTH) {
      for (let k = 1; k < gap; k++) {
        const d = addDays(sorted[i - 1], k);
        if (!all.has(d)) {
          all.add(d);
          filled.push(d);
        }
      }
    }
  }
  return { dates: sortISO(all), filled: sortISO(filled) };
}

/**
 * モードB：日付をタップしたときの次の手動選択リスト
 * - 手動選択済み → 解除
 * - 自動補完された日 → 変更せずエラーを返す（前後の日を解除すると解除される）
 * - 未選択 → 追加
 */
export function tapUnavailable(picked, iso) {
  if (!inPeriod(iso)) return { picked, error: 'OUT_OF_PERIOD' };
  if (picked.includes(iso)) return { picked: picked.filter((d) => d !== iso), error: null };
  const { filled } = fillUnavailable(picked);
  if (filled.includes(iso)) return { picked, error: 'AUTO_FILLED' };
  return { picked: sortISO([...picked, iso]), error: null };
}

/**
 * 回答内容を正規化する（保存前・サーバーと同じ規則）
 * 戻り値: { pickedDates, dates } もしくは例外
 */
export function normalizeAnswer(mode, picked) {
  const list = sortISO(new Set(picked || []));
  if (list.some((d) => !inPeriod(d))) throw new Error('OUT_OF_PERIOD');
  if (mode === MODE.AVAILABLE) {
    if (list.length !== 1) throw new Error('NEED_ONE_START');
    if (!canStartTrip(list[0])) throw new Error('START_TOO_LATE');
    return { pickedDates: list, dates: tripDays(list[0]) };
  }
  if (mode === MODE.UNAVAILABLE) {
    return { pickedDates: list, dates: fillUnavailable(list).dates };
  }
  throw new Error('INVALID_MODE');
}
