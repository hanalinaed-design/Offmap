-- IngNaMap · 잉나맵 — database for shared notes, saves and points.
-- Run once in Supabase → SQL Editor → New query → paste → Run.

create table if not exists public.docs (
  collection text not null,          -- reviews | helpful | saves | names | reports | state
  id         text not null,          -- the owner's user id
  owner      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);

alter table public.docs enable row level security;

-- Everyone (even signed-out visitors) can read notes, helpful marks, saves and display names.
create policy "public read" on public.docs for select
  using (collection in ('reviews','helpful','saves','names'));

-- People can read their own private documents (points/state, their reports).
create policy "own read" on public.docs for select
  using (owner = auth.uid());

-- People can only create or change their own document in each collection.
create policy "own insert" on public.docs for insert
  with check (owner = auth.uid() and id = auth.uid()::text
              and collection in ('reviews','helpful','saves','names','reports','state'));
create policy "own update" on public.docs for update
  using (owner = auth.uid())
  with check (owner = auth.uid() and id = auth.uid()::text);
create policy "own delete" on public.docs for delete
  using (owner = auth.uid());

-- Live updates when someone posts a note.
alter publication supabase_realtime add table public.docs;

-- Curators: read correction reports in Table Editor → docs, filter collection = reports.
