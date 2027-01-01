-- Maya Sports Broadcast Network: Scheduled Auto-Produced Feed (public_pro redacted)
-- Mirrors synchronized live avatar knowledge, breaking injury wires, and 6-format
-- broadcasts across FantasyQuant, SentAIent Hub/Embed, and standalone Maya App.

create table if not exists public.maya_sports_broadcast_feed (
  id text primary key,
  feed_id text not null,
  season integer not null,
  week integer not null,
  trigger_mode text not null,
  trigger_category text not null,
  redaction_tier text not null default 'public_pro',
  generated_at timestamptz not null,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_maya_sports_broadcast_feed_season_week_gen
  on public.maya_sports_broadcast_feed (season, week, generated_at desc);

alter table public.maya_sports_broadcast_feed enable row level security;

drop policy if exists "Public read public_pro maya sports broadcasts" on public.maya_sports_broadcast_feed;
create policy "Public read public_pro maya sports broadcasts"
  on public.maya_sports_broadcast_feed
  for select
  using (redaction_tier = 'public_pro');

drop policy if exists "Service role manage maya sports broadcasts" on public.maya_sports_broadcast_feed;
create policy "Service role manage maya sports broadcasts"
  on public.maya_sports_broadcast_feed
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
