/**
 * デモ用バックエンド（VITE_DEMO_MODE=true のときだけ使用）
 * Supabase を用意する前に画面と操作を確認するためのもので、データはこのブラウザ内にしか保存されない。
 * 本番運用では必ず Supabase を設定すること（複数人での共有はできない）。
 * サーバー（schema.sql）と同じ検証規則を再現している。
 */
import { normalizeAnswer } from './selection.js';
import { cleanName, nameKey } from './names.js';

const KEY = 'wc2027.demoDb';
const listeners = new Set();

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { responses: [] };
  } catch {
    return { responses: [] };
  }
}
function save(db) {
  localStorage.setItem(KEY, JSON.stringify(db));
  listeners.forEach((fn) => fn());
}
const delay = () => new Promise((r) => setTimeout(r, 250));
const publicRow = ({ name_key, ...rest }) => rest;

function validName(n) {
  const v = cleanName(n);
  if (!v) throw new Error('NAME_REQUIRED');
  if (v.length > 30) throw new Error('NAME_TOO_LONG');
  return v;
}

export async function fetchResponses() {
  await delay();
  return load().responses.map(publicRow);
}
export async function fetchSettings() {
  return { expected_total: Number(import.meta.env.VITE_DEMO_EXPECTED_TOTAL) || null };
}
export async function submitResponse({ name, mode, picked }) {
  await delay();
  const db = load();
  const clean = validName(name);
  const { pickedDates, dates } = normalizeAnswer(mode, picked);
  if (db.responses.some((r) => r.name_key === nameKey(clean))) throw new Error('DUPLICATE_NAME');
  const now = new Date().toISOString();
  const row = { id: crypto.randomUUID(), name: clean, name_key: nameKey(clean), mode, picked_dates: pickedDates, dates, created_at: now, updated_at: now };
  db.responses.push(row);
  save(db);
  return publicRow(row);
}
export async function getResponse(id) {
  await delay();
  const row = load().responses.find((r) => r.id === id);
  return row ? publicRow(row) : null;
}
export async function updateResponse(id, { name, mode, picked }) {
  await delay();
  const db = load();
  const row = db.responses.find((r) => r.id === id);
  const clean = validName(name);
  const { pickedDates, dates } = normalizeAnswer(mode, picked);
  if (!row) throw new Error('NOT_FOUND');
  if (db.responses.some((r) => r.id !== id && r.name_key === nameKey(clean))) throw new Error('DUPLICATE_NAME');
  Object.assign(row, { name: clean, name_key: nameKey(clean), mode, picked_dates: pickedDates, dates, updated_at: new Date().toISOString() });
  save(db);
  return publicRow(row);
}
export function subscribe(fn) {
  listeners.add(fn);
  const onStorage = (e) => e.key === KEY && fn();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}
