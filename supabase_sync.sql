-- Intellectual Peach: sync setup. Run once in Supabase > SQL Editor.
-- Safe to run more than once. Every table is private to its owner, using the same
-- policy style as your existing tables.

-- 1) Tasks: use your existing "tags" column, add priority and due date.
alter table public.tasks add column if not exists priority text not null default 'normal';
alter table public.tasks add column if not exists due_date date;
alter table public.tasks add column if not exists notes text not null default '';
alter table public.tasks add column if not exists subtasks jsonb not null default '[]'::jsonb;
alter table public.tasks add column if not exists repeat_rule text not null default 'none';
alter table public.tasks add column if not exists event_id text;
-- (your existing "folder" column is used as the task's list)

-- 2) Calendar events
create table if not exists public.calendar_events (
  id           text primary key,
  user_id      uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title        text not null,
  event_date   date not null,
  start_time   text not null default '09:00',
  duration_min integer not null default 60,
  kind         text not null default 'event',
  updated_at   timestamptz not null default now()
);

alter table public.calendar_events add column if not exists task_id text;

-- 3) Every flashcard review (feeds the Insights page)
create table if not exists public.card_reviews (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  deck_id     text not null,
  card_id     text not null,
  rating      text not null,
  reviewed_at timestamptz not null default now()
);
create index if not exists card_reviews_user_time on public.card_reviews (user_id, reviewed_at desc);

-- 4) When each card is due next (spaced repetition)
create table if not exists public.card_schedule (
  user_id       uuid not null references auth.users(id) on delete cascade default auth.uid(),
  deck_id       text not null,
  card_id       text not null,
  interval_days integer not null default 0,
  ease          real not null default 2.5,
  due_date      date not null,
  primary key (user_id, deck_id, card_id)
);

-- 5) Completed focus sessions
create table if not exists public.focus_sessions (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references auth.users(id) on delete cascade default auth.uid(),
  completed_at timestamptz not null default now(),
  minutes      integer not null default 25
);

-- Row-level security: each person can only see and change their own rows.
alter table public.calendar_events enable row level security;
alter table public.card_reviews    enable row level security;
alter table public.card_schedule   enable row level security;
alter table public.focus_sessions  enable row level security;

drop policy if exists "Users manage their own calendar events" on public.calendar_events;
create policy "Users manage their own calendar events" on public.calendar_events
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage their own card reviews" on public.card_reviews;
create policy "Users manage their own card reviews" on public.card_reviews
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage their own card schedule" on public.card_schedule;
create policy "Users manage their own card schedule" on public.card_schedule
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage their own focus sessions" on public.focus_sessions;
create policy "Users manage their own focus sessions" on public.focus_sessions
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 6) Calendar event extras: description, reminder and linked flashcard deck (one JSON column)
alter table public.calendar_events add column if not exists extra jsonb not null default '{}'::jsonb;

-- 7) Music that follows you across devices (uploaded songs + Spotify / YouTube links)
create table if not exists public.music_tracks (
  id           text primary key,
  user_id      uuid not null references auth.users(id) on delete cascade default auth.uid(),
  kind         text not null default 'file',      -- 'file' (stored in the "music" bucket) or 'link'
  name         text not null,
  provider     text,
  url          text,
  storage_path text,
  size         bigint not null default 0,
  mime         text,
  position     integer not null default 0,
  updated_at   timestamptz not null default now()
);
create index if not exists music_tracks_user_pos on public.music_tracks (user_id, position);
alter table public.music_tracks enable row level security;
drop policy if exists "Users manage their own music" on public.music_tracks;
create policy "Users manage their own music" on public.music_tracks
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Private storage bucket for the audio files. Each person can only touch the folder named after their user id.
insert into storage.buckets (id, name, public) values ('music', 'music', false) on conflict (id) do nothing;
drop policy if exists "Users read their own music files"   on storage.objects;
drop policy if exists "Users add their own music files"    on storage.objects;
drop policy if exists "Users update their own music files" on storage.objects;
drop policy if exists "Users delete their own music files" on storage.objects;
create policy "Users read their own music files"   on storage.objects for select using (bucket_id = 'music' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users add their own music files"    on storage.objects for insert with check (bucket_id = 'music' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users update their own music files" on storage.objects for update using (bucket_id = 'music' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete their own music files" on storage.objects for delete using (bucket_id = 'music' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 8) Small synced settings: day plan, progress trackers, page locks (one row per setting, newest write wins)
create table if not exists public.user_kv (
  user_id    uuid not null references auth.users(id) on delete cascade default auth.uid(),
  key        text not null,
  value      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.user_kv enable row level security;
drop policy if exists "Users manage their own settings" on public.user_kv;
create policy "Users manage their own settings" on public.user_kv
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
