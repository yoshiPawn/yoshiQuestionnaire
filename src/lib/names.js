/** 名前の正規化（サーバーの _clean_name / _name_key と同じ規則） */
export function cleanName(name) {
  return (name || '').normalize('NFKC').trim().replace(/\s+/g, ' ');
}

/** 同一人物判定用のキー（全角/半角・大文字小文字・空白の違いを同一視） */
export function nameKey(name) {
  return cleanName(name).toLowerCase();
}

/** 回答一覧から同じ名前の回答を探す */
export function findByName(responses, name) {
  const key = nameKey(name);
  return responses.find((r) => nameKey(r.name) === key) || null;
}
