-- Mr. Keramika: obsah webu a administrace.
-- Spustit jednou v novém projektu Supabase (SQL Editor nebo migrace).
-- Veřejnost smí číst jen zveřejněný obsah a fotky. Měnit může jen účet
-- zapsaný v tabulce site_admins. Kontroluje to databáze, ne stránka.

create table if not exists public.site_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.site_admins enable row level security;
revoke all on public.site_admins from anon, authenticated;
grant select on public.site_admins to authenticated;
drop policy if exists "Správce vidí svůj záznam" on public.site_admins;
create policy "Správce vidí svůj záznam" on public.site_admins
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.is_site_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.site_admins where user_id = auth.uid());
$$;
revoke all on function public.is_site_admin() from public, anon;
grant execute on function public.is_site_admin() to authenticated;

-- Dva řádky: 'draft' (koncept v administraci) a 'published' (co vidí návštěvníci).
create table if not exists public.site_content (
  id text primary key check (id in ('draft', 'published')),
  content jsonb not null default '{}'::jsonb
    check (jsonb_typeof(content) = 'object' and pg_column_size(content) < 2000000),
  revision bigint not null default 1,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
alter table public.site_content enable row level security;
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant update (content, revision) on public.site_content to authenticated;

create or replace function public.stamp_site_content()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;
drop trigger if exists stamp_site_content on public.site_content;
create trigger stamp_site_content before update on public.site_content
  for each row execute function public.stamp_site_content();

drop policy if exists "Kdokoli čte zveřejněný obsah" on public.site_content;
create policy "Kdokoli čte zveřejněný obsah" on public.site_content
  for select to anon, authenticated using (id = 'published');
drop policy if exists "Správce čte koncept" on public.site_content;
create policy "Správce čte koncept" on public.site_content
  for select to authenticated using ((select public.is_site_admin()));
drop policy if exists "Správce upravuje koncept" on public.site_content;
create policy "Správce upravuje koncept" on public.site_content
  for update to authenticated
  using (id = 'draft' and (select public.is_site_admin()))
  with check (id = 'draft' and (select public.is_site_admin()));

insert into public.site_content (id) values ('draft'), ('published')
  on conflict (id) do nothing;

-- Historie zveřejnění pro případ, že je potřeba vrátit starší verzi.
create table if not exists public.site_history (
  id bigint generated always as identity primary key,
  content jsonb not null,
  published_at timestamptz not null default now(),
  published_by uuid
);
alter table public.site_history enable row level security;
revoke all on public.site_history from anon, authenticated;
grant select on public.site_history to authenticated;
drop policy if exists "Správce čte historii" on public.site_history;
create policy "Správce čte historii" on public.site_history
  for select to authenticated using ((select public.is_site_admin()));

-- Zveřejnění: zkopíruje koncept do veřejné verze, ale jen pokud se koncept
-- mezitím nezměnil (expected_revision) a volá ho správce.
create or replace function public.publish_site(expected_revision bigint)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  draft_content jsonb;
  draft_revision bigint;
  new_revision bigint;
begin
  if not public.is_site_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select content, revision into draft_content, draft_revision
    from public.site_content where id = 'draft' for update;
  if draft_revision is distinct from expected_revision then
    raise exception 'draft changed' using errcode = '40001';
  end if;
  insert into public.site_history (content, published_by)
    select content, updated_by from public.site_content where id = 'published';
  delete from public.site_history where id not in (
    select id from public.site_history order by id desc limit 30);
  -- Neveřejné zakázky z galerie do veřejné verze nekopírovat.
  draft_content := draft_content || jsonb_build_object('projects', coalesce((
    select jsonb_agg(project) from jsonb_array_elements(
      case when jsonb_typeof(draft_content -> 'projects') = 'array'
        then draft_content -> 'projects' else '[]'::jsonb end) as project
    where project ->> 'published' = 'true'), '[]'::jsonb));
  update public.site_content
    set content = draft_content, revision = revision + 1
    where id = 'published'
    returning revision into new_revision;
  return new_revision;
end;
$$;
revoke all on function public.publish_site(bigint) from public, anon;
grant execute on function public.publish_site(bigint) to authenticated;

-- Fotky webu. Názvy souborů jsou otisky obsahu (SHA-256), takže jsou
-- neuhodnutelné. Zákaznické přílohy sem nepatří, ty chodí přes Tally.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Správce nahrává fotky" on storage.objects;
create policy "Správce nahrává fotky" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_site_admin()));
drop policy if exists "Správce vidí fotky" on storage.objects;
create policy "Správce vidí fotky" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (select public.is_site_admin()));
drop policy if exists "Správce maže fotky" on storage.objects;
create policy "Správce maže fotky" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (select public.is_site_admin()));
