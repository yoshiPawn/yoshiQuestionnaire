/**
 * この端末で最後に回答・編集した回答IDを覚えておく（再訪時に「回答済み」を表示するための便利機能）。
 * 回答データ自体はデータベースに保存しており、ここには ID だけを置く。消えても困らない。
 */
const KEY = 'wc2027.myResponseId';

export function loadMyId() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveMyId(id) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* noop */
  }
}

export function clearMyId() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
}
