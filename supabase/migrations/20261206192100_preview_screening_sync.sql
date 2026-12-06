-- The preview's established automation credential stays in Vault.
create function sb99_preview_private.fetch_screenings(work_key text default null, cursor text default '')
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  endpoint constant text := 'https://saudi-99-preview-git-nexus-reference-preview-saudi-byte.vercel.app/api/sb-screenings';
  preview_access text;
  response sb99_preview_http.http_response;
  result jsonb;
begin
  if (work_key is not null and work_key !~ '^[a-z0-9-]{1,70}$') or cursor !~ '^[A-Za-z0-9_=-]{0,200}$' then
    raise exception using message = 'screenings-invalid-query';
  end if;
  select decrypted_secret into strict preview_access from vault.decrypted_secrets
    where name = 'sb99_preview_vercel_watch_automation';
  perform set_config('http.curlopt_timeout_msec','12000',true);
  select * into response from sb99_preview_http.http((
    'GET', endpoint || case when work_key is null then '' else '?work=' || work_key ||
      case when cursor = '' then '' else '&cursor=' || cursor end end,
    array[sb99_preview_http.http_header('x-vercel-protection-bypass',preview_access),
          sb99_preview_http.http_header('Accept','application/json')], null, null
  )::sb99_preview_http.http_request);
  if response.status is distinct from 200 or coalesce(response.content_type,'') not ilike 'application/json%'
    or response.content is null or octet_length(response.content) > 2000000 then
    raise exception using message = 'screenings-http-' || coalesce(response.status::text,'unknown');
  end if;
  result := response.content::jsonb;
  if result->>'status' is distinct from 'connected' then
    raise exception using message = 'screenings-unavailable';
  end if;
  return result;
end;
$$;

create function sb99_preview_private.screening_snapshot_document()
returns jsonb language sql stable security invoker set search_path = '' as $$
  with works as (
    select * from sb99_preview_private.screening_vault
    where document is not null and checked_at > now() - interval '29 days'
  ), episodes as (
    select e.* from sb99_preview_private.screening_episodes e join works using (work_key)
    where e.document is not null and e.checked_at > now() - interval '29 days'
  ), recent as (
    select work_key, null::text as video_id, first_seen_at as added_at from works where not baseline
    union all
    select work_key, document->>'id', first_seen_at from episodes where not baseline
    order by added_at desc, work_key, video_id limit 100
  )
  select jsonb_build_object(
    'collections', coalesce((select jsonb_agg(document order by first_seen_at desc,work_key) from works),'[]'::jsonb),
    'episodes', coalesce((select jsonb_object_agg(work_key, items) from (
      select work_key, jsonb_agg(document order by first_seen_at,video_key) as items from episodes group by work_key
    ) grouped),'{}'::jsonb),
    'recent', coalesce((select jsonb_agg(to_jsonb(recent) order by added_at desc,work_key,video_id) from recent),'[]'::jsonb),
    'validUntil', least(now() + interval '26 hours',
      (select min(checked_at) + interval '30 days' - interval '10 minutes' from works),
      (select min(checked_at) + interval '30 days' - interval '10 minutes' from episodes))
  );
$$;

create function sb99_preview_private.record_screenings(sync_trigger text)
returns bigint language plpgsql security invoker set search_path = '' as $$
declare
  started timestamptz := clock_timestamp();
  catalogue jsonb;
  item jsonb;
  page jsonb;
  episode jsonb;
  work record;
  key text;
  cursor text;
  next_cursor text;
  first_pass boolean;
  errors jsonb := '[]'::jsonb;
  work_count integer := 0;
  episode_count integer := 0;
  saved_run bigint;
  old_collection boolean;
  first_catalogue_at timestamptz;
  catalogue_ok boolean := false;
  source_error text;
begin
  if sync_trigger is null or sync_trigger not in ('manual','cron') then
    raise exception 'invalid trigger';
  end if;
  if not pg_try_advisory_xact_lock(994206,24) then return null; end if;
  old_collection := not exists (select 1 from sb99_preview_private.screening_vault);
  select min(first_seen_at) into first_catalogue_at from sb99_preview_private.screening_vault;
  begin
    catalogue := sb99_preview_private.fetch_screenings();
    if jsonb_typeof(catalogue->'collections') is distinct from 'array' then
      raise exception using message = 'screenings-invalid-catalogue';
    end if;
    for item in select value from jsonb_array_elements(catalogue->'collections') loop
      key := item->>'screening';
      if coalesce(key,'') !~ '^[a-z0-9-]{1,70}$' or nullif(item->>'title','') is null or
        jsonb_typeof(item->'groups') is distinct from 'array' or item->>'sourceEligible' is distinct from 'true' then
        continue;
      end if;
      insert into sb99_preview_private.screening_vault (work_key,document,first_seen_at,checked_at,baseline)
      values (key,item-'sampleEpisodes',started,started,old_collection)
      on conflict (work_key) do update set document=excluded.document,checked_at=excluded.checked_at;
      work_count := work_count + 1;
    end loop;
    catalogue_ok := work_count > 0;
    if not catalogue_ok then errors := errors || jsonb_build_array('catalogue:empty'); end if;
    if catalogue->>'partial' = 'true' then errors := errors || jsonb_build_array('catalogue:partial'); end if;
  exception when others then
    get stacked diagnostics source_error = message_text;
    errors := errors || jsonb_build_array('catalogue:' || case when source_error ~ '^screenings-[a-z0-9-]+$' then source_error else SQLSTATE end);
    work_count := 0;
  end;

  if catalogue_ok then
    for work in
      select work_key,next_page,backfill_done,baseline,page_checked_at
      from sb99_preview_private.screening_vault
      where document->>'individual'='false' and checked_at=started
      order by page_checked_at nulls first,work_key
    loop
      if clock_timestamp() - started > interval '40 seconds' then
        errors := errors || jsonb_build_array('episodes:time-budget');
        exit;
      end if;
      for step in 1..2 loop
        exit when clock_timestamp() - started > interval '40 seconds';
        if step=1 then
          cursor := '';
        else
          -- Resume the oldest outstanding page. Restart stale YouTube cursors.
          cursor := case when work.page_checked_at > started - interval '7 days' and work.next_page <> ''
            then work.next_page else next_cursor end;
          exit when coalesce(cursor,'') = '';
        end if;
        begin
          page := sb99_preview_private.fetch_screenings(work.work_key,cursor);
          if jsonb_typeof(page->'episodes') is distinct from 'array' then
            raise exception using message = 'screenings-invalid-episodes';
          end if;
          next_cursor := coalesce(page->>'next','');
          if next_cursor !~ '^[A-Za-z0-9_=-]{0,200}$' or next_cursor=cursor then next_cursor := ''; end if;
          first_pass := work.baseline and not work.backfill_done;
          for episode in select value from jsonb_array_elements(page->'episodes') loop
            if coalesce(episode->>'id','') !~ '^[A-Za-z0-9_-]{11}$' or nullif(episode->>'title','') is null then
              continue;
            end if;
            insert into sb99_preview_private.screening_episodes (work_key,video_key,document,first_seen_at,checked_at,baseline)
            values (work.work_key,md5(episode->>'id'),episode,started,started,
              first_pass and (first_catalogue_at is null or
                coalesce(episode->>'publishedAt','') < to_char(first_catalogue_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS')))
            on conflict (work_key,video_key) do update set document=excluded.document,checked_at=excluded.checked_at;
            episode_count := episode_count + 1;
          end loop;
          if jsonb_array_length(page->'episodes')=0 and next_cursor='' then
            errors := errors || jsonb_build_array(work.work_key || ':empty-page');
          end if;
          update sb99_preview_private.screening_vault set
            page_checked_at=started,
            next_page=case when step=1 and next_cursor<>'' and work.next_page<>'' and
              work.page_checked_at > started - interval '7 days' then work.next_page else next_cursor end,
            backfill_done=backfill_done or next_cursor=''
            where work_key=work.work_key;
        exception when others then
          get stacked diagnostics source_error = message_text;
          errors := errors || jsonb_build_array(work.work_key || ':' || case when source_error ~ '^screenings-[a-z0-9-]+$' then source_error else SQLSTATE end);
          if step=1 then
            update sb99_preview_private.screening_vault set page_checked_at=started where work_key=work.work_key;
            exit;
          elsif source_error='screenings-http-400' then
            update sb99_preview_private.screening_vault set next_page='' where work_key=work.work_key;
          end if;
        end;
      end loop;
    end loop;
  end if;

  -- Expire only unrefreshed API documents. First-seen dates and local keys remain.
  update sb99_preview_private.screening_episodes set document=null
    where document is not null and checked_at <= started - interval '29 days';
  update sb99_preview_private.screening_vault set document=null,next_page=''
    where document is not null and checked_at <= started - interval '29 days';
  update public.sb99_preview_watch_snapshot set
    payload=jsonb_set(payload,'{screeningVault}',sb99_preview_private.screening_snapshot_document())
    where id='additional';

  insert into sb99_preview_private.screening_sync_runs (trigger_type,started_at,finished_at,catalogue_refreshed,
    works_fetched,episodes_fetched,works_saved,episodes_saved,failures)
  values (sync_trigger,started,clock_timestamp(),catalogue_ok,work_count,episode_count,
    (select count(*) from sb99_preview_private.screening_vault where document is not null),
    (select count(*) from sb99_preview_private.screening_episodes where document is not null),errors)
  returning id into saved_run;
  return saved_run;
end;
$$;

revoke all on function sb99_preview_private.fetch_screenings(text,text),
  sb99_preview_private.screening_snapshot_document(),
  sb99_preview_private.record_screenings(text) from public, anon, authenticated;
