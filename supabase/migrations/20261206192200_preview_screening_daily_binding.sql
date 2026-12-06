-- Protect the optional screening projection when the Commons importer updates its payload.
create function sb99_preview_private.keep_screening_projection()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if old.payload ? 'screeningVault' and not (new.payload ? 'screeningVault') then
    new.payload := jsonb_set(new.payload,'{screeningVault}',old.payload->'screeningVault');
  end if;
  return new;
end;
$$;

create trigger sb99_keep_screening_projection before update of payload on public.sb99_preview_watch_snapshot
  for each row when (old.id='additional') execute function sb99_preview_private.keep_screening_projection();

create function sb99_preview_private.refresh_watch_and_screenings()
returns void language plpgsql security invoker set search_path = '' as $$
declare
  screening_started timestamptz;
begin
  perform sb99_preview_private.record_watch_refresh('cron');
  screening_started := clock_timestamp();
  begin
    perform sb99_preview_private.record_screenings('cron');
  exception when others then
    insert into sb99_preview_private.screening_sync_runs (trigger_type,started_at,finished_at,catalogue_refreshed,
      works_fetched,episodes_fetched,works_saved,episodes_saved,failures)
    values ('cron',screening_started,clock_timestamp(),false,0,0,
      (select count(*) from sb99_preview_private.screening_vault where document is not null),
      (select count(*) from sb99_preview_private.screening_episodes where document is not null),
      jsonb_build_array('sync:' || SQLSTATE));
  end;
end;
$$;

revoke all on function sb99_preview_private.keep_screening_projection(),
  sb99_preview_private.refresh_watch_and_screenings() from public, anon, authenticated;

do $$
declare
  existing_job bigint;
begin
  select jobid into strict existing_job from cron.job
    where jobname='sb99-preview-watch-fetch' and active and schedule='0 0 * * *'
      and username=current_user and command='select sb99_preview_private.record_watch_refresh(''cron'');';
  perform cron.alter_job(existing_job, command => 'select sb99_preview_private.refresh_watch_and_screenings();');
end;
$$;
