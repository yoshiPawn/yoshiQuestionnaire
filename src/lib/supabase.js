import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** デモモード（Supabase なし・このブラウザ内だけで動作確認する開発用モード） */
export const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

export const isConfigured = Boolean(url && anonKey);

// フロントエンドには「anon（公開）キー」のみを使用する。service_role キーは絶対に入れないこと。
export const supabase = isConfigured
  ? createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;
