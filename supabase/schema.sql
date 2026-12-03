-- =====================================================================
-- 冬合宿 2027 日程アンケート : Supabase 初期設定 SQL
-- Supabase ダッシュボード → SQL Editor に貼り付けて実行してください。
-- 何度実行しても壊れないように作ってあります（再実行可）。
-- =====================================================================
--
-- 設計方針
--  * responses    : 回答データ（誰でも閲覧可・直接書き込み不可）
--  * app_settings : 参加予定人数など（誰でも閲覧可・ダッシュボードからのみ変更）
--  * 書き込みはすべて SECURITY DEFINER の RPC 関数経由で行い、関数内で入力を検証する。
--  * 編集は「回答済みの名簿から名前を選ぶ」方式（本人確認なし・仲間内の信頼前提）。
--  * 名前の重複は正規化した name_key の UNIQUE 制約で防止（同時送信でも二重登録されない）。
-- =====================================================================


-- ---------------------------------------------------------------------
-- テーブル
-- ---------------------------------------------------------------------
create table if not exists public.responses (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 30),
  name_key      text not null unique,
  mode          text not null check (mode in ('available', 'unavailable')),
  picked_dates  date[] not null default '{}',   -- 本人が実際にタップした日（編集時の復元用）
  dates         date[] not null default '{}',   -- 正規化後の日付（行ける日モード=3日間 / 行けない日モード=補完後の行けない日）
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- 旧バージョン（編集用URL方式）からの移行：不要になったオブジェクトを削除
drop function if exists public.get_my_response(text);
drop function if exists public.update_response(text, text, text, date[]);
drop function if exists public._hash_token(text);
drop function if exists public._check_token(text);
drop table if exists public.response_secrets;

create table if not exists public.app_settings (
  id              int primary key default 1 check (id = 1),
  expected_total  int check (expected_total is null or expected_total > 0),  -- 全参加予定人数（未設定なら NULL）
  updated_at      timestamptz not null default now()
);
insert into public.app_settings (id) values (1) on conflict (id) do nothing;

create index if not exists responses_updated_at_idx on public.responses (updated_at desc);

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.responses        enable row level security;
alter table public.app_settings     enable row level security;

-- 公開読み取り
drop policy if exists "responses are public" on public.responses;
create policy "responses are public" on public.responses
  for select to anon, authenticated using (true);

drop policy if exists "settings are public" on public.app_settings;
create policy "settings are public" on public.app_settings
  for select to anon, authenticated using (true);

-- 念のためテーブル権限レベルでも書き込みを剥奪
revoke all on public.responses        from anon, authenticated;
revoke all on public.app_settings     from anon, authenticated;
grant select on public.responses    to anon, authenticated;
grant select on public.app_settings to anon, authenticated;

-- ---------------------------------------------------------------------
-- 内部関数（anon からは実行不可）
-- ---------------------------------------------------------------------

-- 名前の正規化（全角/半角・大文字小文字・前後空白・連続空白の違いを同一視）
create or replace function public._name_key(p_name text)
returns text language sql immutable as $$
  select lower(regexp_replace(btrim(normalize(coalesce(p_name, ''), NFKC)), '\s+', ' ', 'g'));
$$;

create or replace function public._clean_name(p_name text)
returns text language plpgsql immutable as $$
declare v text;
begin
  v := regexp_replace(btrim(normalize(coalesce(p_name, ''), NFKC)), '\s+', ' ', 'g');
  if char_length(v) < 1 then
    raise exception 'NAME_REQUIRED' using errcode = 'P0001';
  end if;
  if char_length(v) > 30 then
    raise exception 'NAME_TOO_LONG' using errcode = 'P0001';
  end if;
  return v;
end $$;

-- 回答日付の検証・正規化（フロントエンドの src/lib/selection.js と同じ規則）
create or replace function public._normalize_dates(p_mode text, p_picked date[])
returns date[] language plpgsql immutable as $$
declare
  v_picked date[];
  v_out    date[] := '{}';
  v_prev   date;
  d        date;
  k        int;
begin
  select coalesce(array_agg(distinct x order by x), '{}') into v_picked
    from unnest(coalesce(p_picked, '{}')) as x where x is not null;

  if exists (select 1 from unnest(v_picked) x where x < date '2027-01-01' or x > date '2027-03-31') then
    raise exception 'OUT_OF_PERIOD' using errcode = 'P0001';
  end if;

  if p_mode = 'available' then
    -- 開始日は複数可。各開始日から 3 日間を行ける日とする（重なりはまとめる）
    if cardinality(v_picked) < 1 then
      raise exception 'NEED_ONE_START' using errcode = 'P0001';
    end if;
    if exists (select 1 from unnest(v_picked) x where x > date '2027-03-29') then
      raise exception 'START_TOO_LATE' using errcode = 'P0001';
    end if;
    select array_agg(distinct s.day + g.n order by s.day + g.n) into v_out
      from unnest(v_picked) as s(day) cross join generate_series(0, 2) as g(n);
    return v_out;

  elsif p_mode = 'unavailable' then
    -- 行けない日と行けない日の間に 3 日間の空きがなければ、間の日も行けない日にする
    foreach d in array v_picked loop
      if v_prev is not null and (d - v_prev - 1) between 1 and 2 then
        for k in 1 .. (d - v_prev - 1) loop
          v_out := v_out || (v_prev + k);
        end loop;
      end if;
      v_out := v_out || d;
      v_prev := d;
    end loop;
    return v_out;
  end if;

  raise exception 'INVALID_MODE' using errcode = 'P0001';
end $$;

create or replace function public._response_json(r public.responses)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'id', r.id, 'name', r.name, 'mode', r.mode,
    'picked_dates', to_jsonb(r.picked_dates), 'dates', to_jsonb(r.dates),
    'created_at', r.created_at, 'updated_at', r.updated_at);
$$;

-- ---------------------------------------------------------------------
-- 公開 RPC
-- ---------------------------------------------------------------------

-- 新規回答：保存した回答を返す
create or replace function public.submit_response(p_name text, p_mode text, p_picked date[])
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_name  text := public._clean_name(p_name);
  v_dates date[] := public._normalize_dates(p_mode, p_picked);
  v_row   public.responses;
begin
  begin
    insert into public.responses (name, name_key, mode, picked_dates, dates)
    values (v_name, public._name_key(v_name), p_mode,
            (select coalesce(array_agg(distinct x order by x), '{}') from unnest(coalesce(p_picked, '{}')) x where x is not null),
            v_dates)
    returning * into v_row;
  exception when unique_violation then
    raise exception 'DUPLICATE_NAME' using errcode = 'P0001';
  end;
  return public._response_json(v_row);
end $$;

-- 回答の上書き（名簿から選んだ回答 ID を指定）
create or replace function public.update_response(p_id uuid, p_name text, p_mode text, p_picked date[])
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_name  text := public._clean_name(p_name);
  v_dates date[] := public._normalize_dates(p_mode, p_picked);
  v_row   public.responses;
begin
  begin
    update public.responses
       set name = v_name, name_key = public._name_key(v_name), mode = p_mode,
           picked_dates = (select coalesce(array_agg(distinct x order by x), '{}') from unnest(coalesce(p_picked, '{}')) x where x is not null),
           dates = v_dates, updated_at = now()
     where id = p_id
    returning * into v_row;
  exception when unique_violation then
    raise exception 'DUPLICATE_NAME' using errcode = 'P0001';
  end;
  if v_row.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  return public._response_json(v_row);
end $$;

-- ---------------------------------------------------------------------
-- 既存の回答を現在の補完ルールで再計算（ルール変更時のため。何度実行しても安全）
-- ---------------------------------------------------------------------
update public.responses
   set dates = public._normalize_dates(mode, picked_dates)
 where dates is distinct from public._normalize_dates(mode, picked_dates);

-- 実行権限：内部関数は anon から隠し、公開 RPC のみ許可
revoke all on function public._name_key(text)                  from public, anon, authenticated;
revoke all on function public._clean_name(text)                from public, anon, authenticated;
revoke all on function public._normalize_dates(text, date[])   from public, anon, authenticated;
revoke all on function public._response_json(public.responses) from public, anon, authenticated;

revoke all on function public.submit_response(text, text, date[])       from public;
revoke all on function public.update_response(uuid, text, text, date[]) from public;
grant execute on function public.submit_response(text, text, date[])       to anon, authenticated;
grant execute on function public.update_response(uuid, text, text, date[]) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Realtime（回答が更新されたら結果ページへ即時反映）
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'responses') then
    alter publication supabase_realtime add table public.responses;
  end if;
end $$;
