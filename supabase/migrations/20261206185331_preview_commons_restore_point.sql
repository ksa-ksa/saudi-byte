create table sb99_preview_private.commons_restore_point_v1 (
 id boolean primary key default true check(id),
 captured_at timestamptz not null,
 catalogue jsonb not null check(jsonb_typeof(catalogue)='array')
);
alter table sb99_preview_private.commons_restore_point_v1 enable row level security;
revoke all on sb99_preview_private.commons_restore_point_v1 from public, anon, authenticated;
insert into sb99_preview_private.commons_restore_point_v1 (captured_at,catalogue)
select clock_timestamp(),jsonb_agg(v)
from public.sb99_preview_watch_snapshot s cross join lateral jsonb_array_elements(s.payload->'collections') v
where s.id='additional' and v->>'provider'='wikimedia' and v#>>'{sampleEpisode,license}' in ('CC BY 3.0','CC BY 4.0')
having count(*)>0;
