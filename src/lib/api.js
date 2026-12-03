/**
 * データアクセス層
 * 画面からはこのファイルの関数だけを呼ぶ。Supabase の RPC / テーブル名はここに集約。
 */
import { isConfigured, isDemoMode, supabase } from './supabase.js';
import * as demo from './demoBackend.js';

const RESPONSE_COLUMNS = 'id,name,mode,picked_dates,dates,created_at,updated_at';

function ensure() {
  if (!isConfigured) throw new Error('NOT_CONFIGURED');
}

async function rpc(fn, args) {
  ensure();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message || error.code || 'UNKNOWN');
  return data;
}

/** 全員の回答（公開） */
export async function fetchResponses() {
  if (isDemoMode) return demo.fetchResponses();
  ensure();
  const { data, error } = await supabase.from('responses').select(RESPONSE_COLUMNS).order('created_at');
  if (error) throw new Error(error.message);
  return data;
}

/** 設定（参加予定人数） */
export async function fetchSettings() {
  if (isDemoMode) return demo.fetchSettings();
  ensure();
  const { data, error } = await supabase.from('app_settings').select('expected_total,updated_at').eq('id', 1).maybeSingle();
  if (error) throw new Error(error.message);
  return data || { expected_total: null };
}

/** 新規回答 → 保存された回答 */
export async function submitResponse({ name, mode, picked }) {
  if (isDemoMode) return demo.submitResponse({ name, mode, picked });
  return rpc('submit_response', { p_name: name, p_mode: mode, p_picked: picked });
}

/** ID で回答を1件取得（無ければ null） */
export async function getResponse(id) {
  if (isDemoMode) return demo.getResponse(id);
  ensure();
  if (!/^[0-9a-f-]{36}$/i.test(id || '')) return null;
  const { data, error } = await supabase.from('responses').select(RESPONSE_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** 回答を上書き */
export async function updateResponse(id, { name, mode, picked }) {
  if (isDemoMode) return demo.updateResponse(id, { name, mode, picked });
  return rpc('update_response', { p_id: id, p_name: name, p_mode: mode, p_picked: picked });
}

/** 回答の変更を購読（Realtime）。解除関数を返す */
export function subscribeResponses(onChange) {
  if (isDemoMode) return demo.subscribe(onChange);
  if (!isConfigured) return () => {};
  const channel = supabase
    .channel('responses-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'responses' }, () => onChange())
    .subscribe();
  return () => supabase.removeChannel(channel);
}
