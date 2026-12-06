do $$
declare job_id bigint;
begin
 select jobid into strict job_id from cron.job where jobname='sb99-preview-watch-fetch' and schedule='0 */6 * * *' and active and username=current_user;
 perform cron.alter_job(job_id, schedule => '0 0 * * *');
end;
$$;
