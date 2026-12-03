import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchResponses, fetchSettings, subscribeResponses } from '../lib/api.js';
import { messageFor } from '../lib/errors.js';

const POLL_MS = 30000;

/**
 * 全員の回答を取得し、更新を自動反映する。
 * Realtime で即時反映 + 念のため 30 秒ごと・画面復帰時にも再取得。
 */
export function useResponses() {
  const [state, setState] = useState({ responses: [], settings: { expected_total: null }, loading: true, error: null, fetchedAt: null });
  const inflight = useRef(false);

  const reload = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    try {
      const [responses, settings] = await Promise.all([fetchResponses(), fetchSettings()]);
      setState({ responses, settings, loading: false, error: null, fetchedAt: new Date() });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: messageFor(e) }));
    } finally {
      inflight.current = false;
    }
  }, []);

  useEffect(() => {
    reload();
    const unsubscribe = subscribeResponses(() => reload());
    const timer = setInterval(() => document.visibilityState === 'visible' && reload(), POLL_MS);
    const onVisible = () => document.visibilityState === 'visible' && reload();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      unsubscribe();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [reload]);

  return { ...state, reload };
}
