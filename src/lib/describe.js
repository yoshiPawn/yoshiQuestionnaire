/** 回答内容の説明文（確認画面・編集画面で共通） */
import { MODE } from '../config/camp.js';
import { formatJa, formatRange, groupRanges, rangeDays } from './dates.js';
import { fillUnavailable, tripDays } from './selection.js';
import { PERIOD_END, PERIOD_START } from '../config/camp.js';

const TOTAL_DAYS = rangeDays(PERIOD_START, PERIOD_END).length;

export function describeAnswer(mode, { start, picked }) {
  if (mode === MODE.AVAILABLE) {
    if (!start) return { dates: [], ranges: [], text: 'まだ開始日が選ばれていません。', ready: false };
    const days = tripDays(start);
    const crosses = days[0].slice(0, 7) !== days[2].slice(0, 7);
    return {
      dates: days,
      ranges: [[days[0], days[2]]],
      text: `${formatJa(days[0])}〜${formatJa(days[2])}の3日間は「行ける日」、それ以外の${TOTAL_DAYS - 3}日間は「行けない日」として集計されます。${crosses ? '（月をまたぐ日程です）' : ''}`,
      ready: true,
    };
  }
  if (mode === MODE.UNAVAILABLE) {
    const { dates, filled } = fillUnavailable(picked || []);
    if (!dates.length) {
      return {
        dates,
        ranges: [],
        filled,
        text: `行けない日はありません。期間中の${TOTAL_DAYS}日間すべてを「行ける日」として集計します。`,
        ready: true,
      };
    }
    return {
      dates,
      ranges: groupRanges(dates),
      filled,
      text: `選んだ${dates.length}日間は「行けない日」、それ以外の${TOTAL_DAYS - dates.length}日間は「行ける日」として集計されます。${
        filled.length ? `間に3日間の空きがないため、${filled.map((d) => formatJa(d)).join('・')}を自動で行けない日にしています。` : ''
      }`,
      ready: true,
    };
  }
  return { dates: [], ranges: [], text: '', ready: false };
}

export { formatRange };
