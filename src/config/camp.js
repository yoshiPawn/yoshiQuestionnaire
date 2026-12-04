/**
 * 冬合宿の確定事項・期間設定
 * 内容を変更したい場合はこのファイルを編集してください。
 */

export const CAMP = {
  title: 'NCC26 冬合宿日程アンケート', // ページ名・共有時のタイトル
  eventLabel: 'NCC26', // トップ画面のタイトル上に表示
  heroTitle: '冬合宿日程アンケート', // トップ画面の大見出し
  shortTitle: 'NCC26 冬合宿', // 画面上部バーの表示（スマホで収まる短い名前）
  subtitle: 'WINTER CAMP IN NIIGATA',
  place: '新潟',
  days: '3日間（二泊三日）',
  budget: '3万円〜4万円',
  allActivities: [
    { id: 'onsen', label: '温泉', icon: '♨️', note: '全員で温泉に入ります' },
  ],
  optionalActivities: [
    { id: 'ski', label: 'スキー', icon: '⛷️' },
    { id: 'stars', label: '天体観測', icon: '🔭' },
    { id: 'ashiyu', label: '足湯', icon: '🦶' },
    { id: 'nindai', label: 'ニンダイ', icon: '🎮' },
    { id: 'sushi', label: '寿司づくり', icon: '🍣' },
    { id: 'mahjong', label: '麻雀', icon: '🀄' },
    { id: 'cosplay', label: 'コスプレ', icon: '🎭' },
    { id: 'sightseeing', label: '観光', icon: '🗺️' },
  ],
};

/** 回答可能期間（両端含む） */
export const PERIOD_START = '2027-01-01';
export const PERIOD_END = '2027-03-31';

/** 合宿日数（連続日数） */
export const TRIP_LENGTH = 3;

/** 開始日として選べる最終日（3/31 - 2日 = 3/29） */
export const LAST_START = '2027-03-29';

/** カレンダーに表示する月 */
export const MONTHS = [
  { y: 2027, m: 1 },
  { y: 2027, m: 2 },
  { y: 2027, m: 3 },
];

/** 2027年1〜3月の祝日（カレンダー表示用） */
export const HOLIDAYS = {
  '2027-01-01': '元日',
  '2027-01-11': '成人の日',
  '2027-02-11': '建国記念の日',
  '2027-02-23': '天皇誕生日',
  '2027-03-21': '春分の日',
  '2027-03-22': '振替休日',
};

export const NAME_MAX_LENGTH = 30;

export const MODE = {
  AVAILABLE: 'available',
  UNAVAILABLE: 'unavailable',
};

export const MODE_LABEL = {
  available: '行ける日を選ぶ',
  unavailable: '行けない日を選ぶ',
};
