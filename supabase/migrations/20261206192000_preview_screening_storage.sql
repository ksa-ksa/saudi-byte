-- Private storage for the existing preview's official screening programme.
create table sb99_preview_private.screening_vault (
  work_key text primary key,
  document jsonb,
  first_seen_at timestamptz not null,
  checked_at timestamptz not null,
  baseline boolean not null,
  next_page text not null default '',
  backfill_done boolean not null default false,
  page_checked_at timestamptz
);

create table sb99_preview_private.screening_episodes (
  work_key text not null references sb99_preview_private.screening_vault(work_key),
  video_key text not null,
  document jsonb,
  first_seen_at timestamptz not null,
  checked_at timestamptz not null,
  baseline boolean not null,
  primary key (work_key, video_key)
);

create table sb99_preview_private.screening_sync_runs (
  id bigint generated always as identity primary key,
  trigger_type text not null check (trigger_type in ('manual', 'cron')),
  started_at timestamptz not null,
  finished_at timestamptz not null,
  catalogue_refreshed boolean not null,
  works_fetched integer not null,
  episodes_fetched integer not null,
  works_saved integer not null,
  episodes_saved integer not null,
  failures jsonb not null
);

alter table sb99_preview_private.screening_vault enable row level security;
alter table sb99_preview_private.screening_episodes enable row level security;
alter table sb99_preview_private.screening_sync_runs enable row level security;
revoke all on table sb99_preview_private.screening_vault, sb99_preview_private.screening_episodes,
  sb99_preview_private.screening_sync_runs from public, anon, authenticated;
