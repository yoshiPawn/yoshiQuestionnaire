-- =====================================================================
-- 管理者向け SQL（Supabase ダッシュボード → SQL Editor で必要なものだけ実行）
-- =====================================================================

-- ① 全参加予定人数を設定（結果ページに「未回答 ◯人」が表示される）
update public.app_settings set expected_total = 12, updated_at = now() where id = 1;
-- 未設定に戻す
-- update public.app_settings set expected_total = null, updated_at = now() where id = 1;

-- ② 回答一覧を確認
-- select name, mode, dates, created_at, updated_at from public.responses order by created_at;

-- ③ いたずら・テスト回答を削除
-- delete from public.responses where name = '削除したい名前';

-- ④ 全回答をリセット（本番前のテストデータ削除など）
-- truncate public.responses;
