-- オンラインカタン：世界の試合ログ・結果保存テーブル
-- Supabase Dashboard (https://supabase.com/dashboard/project/jpggxosenzbbxvtwtgrj/sql/new)
-- でこの SQL をそのまま貼り付けて Run するだけで有効になります。

create table if not exists public.catan_matches (
  id uuid primary key default gen_random_uuid(),
  room_code text not null,
  status text not null default 'started', -- 'started' | 'finished'
  mode text not null default 'standard',  -- 'standard' | 'ck'
  winning_vp integer not null default 10,
  host_name text not null,
  host_lang text,                         -- 'ja' | 'en' | 'es'
  host_timezone text,                     -- 例: 'Asia/Tokyo', 'America/Mexico_City'
  player_count integer not null default 4,
  human_count integer not null default 1,
  bot_count integer not null default 3,
  players jsonb not null default '[]'::jsonb,
  winner_name text,
  winner_is_bot boolean,
  winner_vp integer,
  turn_number integer default 0,
  total_rolls integer default 0,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_catan_matches_created_at
  on public.catan_matches (created_at desc);

alter table public.catan_matches enable row level security;

-- 誰でも試合開始を記録できる
drop policy if exists "catan_matches_insert_anon" on public.catan_matches;
create policy "catan_matches_insert_anon"
  on public.catan_matches
  for insert
  to anon, authenticated
  with check (true);

-- 試合終了時の結果更新（started -> finished）を許可
drop policy if exists "catan_matches_update_anon" on public.catan_matches;
create policy "catan_matches_update_anon"
  on public.catan_matches
  for update
  to anon, authenticated
  using (status = 'started')
  with check (status in ('started', 'finished'));

-- 世界の試合履歴を閲覧できる
drop policy if exists "catan_matches_select_anon" on public.catan_matches;
create policy "catan_matches_select_anon"
  on public.catan_matches
  for select
  to anon, authenticated
  using (true);
