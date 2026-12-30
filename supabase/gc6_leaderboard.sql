-- ============================================================
-- Grand City VI — Leonida Mod: cloud leaderboard (optional)
-- ============================================================
-- The game works 100% offline with a local leaderboard.
-- To enable the shared cloud leaderboard:
--   1. Run this SQL in your Supabase project's SQL Editor.
--   2. In js/main.js, set the CLOUD config near the top:
--        const CLOUD = { url: 'https://<project>.supabase.co', anonKey: '<publishable key>' };
--      (A publishable key 'gc6_leaderboard' was created for project
--       vviwfxbetrfzmygmmtje / aladdin-ai on 2026-12-30 — see README.)
--   3. Scores auto-submit on every mission completion; the phone (P)
--      shows the cloud top-5. RLS limits anon users to read + insert
--      on this table only.
-- ============================================================

create table if not exists public.gc6_scores (
  id          bigint generated always as identity primary key,
  player_name text not null default 'Leonida Legend',
  score       integer not null default 0,
  money       integer not null default 0,
  packages    integer not null default 0,
  created_at  timestamptz not null default now()
);

alter table public.gc6_scores enable row level security;

drop policy if exists "gc6 anon read" on public.gc6_scores;
create policy "gc6 anon read"
  on public.gc6_scores for select to anon using (true);

drop policy if exists "gc6 anon insert" on public.gc6_scores;
create policy "gc6 anon insert"
  on public.gc6_scores for insert to anon with check (true);

create index if not exists gc6_scores_score_idx on public.gc6_scores (score desc);
