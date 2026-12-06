-- Run after supabase_stub.sql and supabase/schema.sql. Any failed check raises.
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-00000000000a', 'roman@example.test'),
                              ('00000000-0000-0000-0000-00000000000b', 'stranger@example.test');
insert into public.site_admins (user_id) values ('00000000-0000-0000-0000-00000000000a');

create function pg_temp.expect_fail(sql text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then return; end;
  raise exception 'expected failure: %', sql;
end $$;

-- Visitor (anon): sees only published content, cannot write.
set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  if (select count(*) from public.site_content) <> 1 then raise exception 'anon sees draft'; end if;
  if (select id from public.site_content) <> 'published' then raise exception 'anon row'; end if;
end $$;
select pg_temp.expect_fail($$update public.site_content set content = '{"x":1}' where id = 'published'$$);
select pg_temp.expect_fail($$select public.publish_site(1)$$);
select pg_temp.expect_fail($$insert into storage.objects (bucket_id, name) values ('media', 'a.webp')$$);
select pg_temp.expect_fail($$select * from public.site_admins$$);
reset role;

-- Signed-in stranger: same as visitor.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
do $$ begin
  if (select count(*) from public.site_content) <> 1 then raise exception 'stranger sees draft'; end if;
  if (select count(*) from public.site_admins) <> 0 then raise exception 'stranger sees admins'; end if;
  update public.site_content set content = '{"x":1}', revision = 99 where id = 'draft';
  if found then raise exception 'stranger updated draft'; end if;
end $$;
select pg_temp.expect_fail($$select public.publish_site(1)$$);
select pg_temp.expect_fail($$insert into storage.objects (bucket_id, name) values ('media', 'a.webp')$$);
select pg_temp.expect_fail($$insert into public.site_admins values ('00000000-0000-0000-0000-00000000000b')$$);
reset role;

-- Administrator: edits draft, cannot touch published directly, publishes.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$ begin
  if (select count(*) from public.site_content) <> 2 then raise exception 'admin cannot see draft'; end if;
  update public.site_content set content = '{"company":{"phone":"+386 1"},"projects":[{"id":1,"published":true},{"id":2,"published":false}]}', revision = 2
    where id = 'draft' and revision = 1;
  if not found then raise exception 'admin could not save'; end if;
  update public.site_content set content = '{}' where id = 'draft' and revision = 1;
  if found then raise exception 'stale revision accepted'; end if;
  update public.site_content set content = '{"hack":1}' where id = 'published';
  if found then raise exception 'admin wrote published directly'; end if;
end $$;
select pg_temp.expect_fail($$select public.publish_site(1)$$);
select public.publish_site(2);
do $$ begin
  if (select content -> 'company' ->> 'phone' from public.site_content where id = 'published') <> '+386 1' then
    raise exception 'publish did not copy'; end if;
  if (select jsonb_array_length(content -> 'projects') from public.site_content where id = 'published') <> 1 then
    raise exception 'unpublished project leaked'; end if;
  if (select count(*) from public.site_history) <> 1 then raise exception 'history missing'; end if;
  if (select updated_by from public.site_content where id = 'draft') <> '00000000-0000-0000-0000-00000000000a' then
    raise exception 'updated_by not stamped'; end if;
end $$;
insert into storage.objects (bucket_id, name) values ('media', 'a.webp');
select pg_temp.expect_fail($$insert into storage.objects (bucket_id, name) values ('other', 'a.webp')$$);
reset role;

set role anon;
do $$ begin
  if (select content -> 'company' ->> 'phone' from public.site_content) <> '+386 1' then raise exception 'anon stale'; end if;
end $$;
reset role;
select 'ALL RULE CHECKS PASSED';
