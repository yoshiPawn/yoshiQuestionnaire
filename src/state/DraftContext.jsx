import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * 回答中の下書き（画面をまたいで保持）
 *  name       : 名前
 *  mode       : 'available' | 'unavailable' | null
 *  start      : モードAの開始日
 *  picked     : モードBで手動選択した行けない日
 *  editId     : 編集中なら回答ID（新規回答なら null）
 * リロードしても消えないよう sessionStorage に保存（回答データの保存先ではない）。
 */
const KEY = 'wc2027.draft';
const EMPTY = { name: '', mode: null, start: null, picked: [], editId: null };

const DraftContext = createContext(null);

function initial() {
  try {
    return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY)) };
  } catch {
    return EMPTY;
  }
}

export function DraftProvider({ children }) {
  const [draft, setDraft] = useState(initial);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(draft));
    } catch {
      /* noop */
    }
  }, [draft]);

  const update = useCallback((patch) => setDraft((d) => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch) })), []);
  const reset = useCallback((patch = {}) => setDraft({ ...EMPTY, ...patch }), []);

  /** 既存の回答を下書きに読み込む（編集用） */
  const loadFromResponse = useCallback((response) => {
    const isA = response.mode === 'available';
    setDraft({
      name: response.name,
      mode: response.mode,
      start: isA ? response.picked_dates[0] || response.dates[0] || null : null,
      picked: isA ? [] : response.picked_dates,
      editId: response.id,
    });
  }, []);

  const value = useMemo(() => ({ draft, update, reset, loadFromResponse }), [draft, update, reset, loadFromResponse]);
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
}

export function useDraft() {
  return useContext(DraftContext);
}

/** 下書きから保存用の picked 配列を作る */
export function pickedForSave(draft) {
  return draft.mode === 'available' ? (draft.start ? [draft.start] : []) : draft.picked;
}
