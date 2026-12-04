import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * 公開URL（リンク共有時のサムネイル画像の絶対URLに使う）
 *  1. 環境変数 SITE_URL があればそれを使う（独自ドメインにした場合など）
 *  2. Vercel 上でビルドした場合は本番URLを自動で使う
 *  3. どちらもなければ既定の公開URL
 */
const SITE_URL = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  'https://yoshi-questionnaire.vercel.app'
).replace(/\/$/, '');

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'site-url',
      transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', SITE_URL),
    },
  ],
  base: './',
  server: { host: true },
});
