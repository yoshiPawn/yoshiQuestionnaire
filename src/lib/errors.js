/** サーバー・クライアント共通のエラーコード → 表示メッセージ */
const MESSAGES = {
  DUPLICATE_NAME:
    'この名前はすでに回答済みです。ご自身の回答であれば「回答を編集する」の名簿から名前を選んで編集してください。別の方の場合は、区別できる名前（例：名前＋イニシャル）にしてください。',
  NAME_REQUIRED: '名前を入力してください。',
  NAME_TOO_LONG: '名前は30文字以内で入力してください。',
  NEED_ONE_START: '開始日（1日目）を1つ以上選んでください。',
  START_TOO_LATE: '3日間が3月31日までに収まるよう、開始日は3月29日以前を選んでください。',
  OUT_OF_PERIOD: '2027年1月1日〜3月31日の範囲で選んでください。',
  INVALID_MODE: '回答方法を選んでください。',
  NOT_FOUND: '回答が見つかりません。削除された可能性があります。名簿から選び直してください。',
  NOT_CONFIGURED: 'データベースが設定されていません（管理者向け：.env を確認してください）。',
  NETWORK: '通信に失敗しました。電波の良い場所でもう一度お試しください。',
};

export function messageFor(error) {
  const code = codeOf(error);
  return MESSAGES[code] || `エラーが発生しました。時間をおいて再度お試しください。（${code}）`;
}

export function codeOf(error) {
  if (!error) return 'UNKNOWN';
  const raw = typeof error === 'string' ? error : error.message || error.code || '';
  const known = Object.keys(MESSAGES).find((k) => raw.includes(k));
  if (known) return known;
  if (/fetch|network|Failed to fetch|timeout/i.test(raw)) return 'NETWORK';
  return raw || 'UNKNOWN';
}
