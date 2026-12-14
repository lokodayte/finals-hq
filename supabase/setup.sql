-- Finals HQ cloud sync: run this once in your Supabase project (SQL Editor → New query → paste → Run).
-- It is safe to run again: nothing is deleted.
--
-- What it makes:
--   fhq_records : your study data as many small records (one row = one answer, one draft, one task …)
--   fhq_heads   : one row per account with the number of the last change (open devices listen to it)
--   bucket "fhq": PRIVATE storage for handwriting and backups
-- Every table has Row Level Security: an account can only see and change its own rows. Visitors who are not signed in get nothing.

create table if not exists public.fhq_records (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  k          text        not null check (char_length(k) between 1 and 400),
  v          text        check (v is null or octet_length(v) <= 4000000),   -- JSON text; null = deleted
  deleted    boolean     not null default false,
  ver        bigint      not null,                                          -- number of the change (per account, always growing)
  ts         bigint      not null default 0,                                -- when the device changed it (ms)
  dev        text        check (dev is null or char_length(dev) <= 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, k)
);
create index if not exists fhq_records_ver on public.fhq_records (user_id, ver);

create table if not exists public.fhq_heads (
  user_id    uuid        primary key default auth.uid() references auth.users (id) on delete cascade,
  seq        bigint      not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.fhq_records enable row level security;
alter table public.fhq_heads   enable row level security;
alter table public.fhq_records force row level security;
alter table public.fhq_heads   force row level security;

drop policy if exists "own records: read"   on public.fhq_records;
drop policy if exists "own records: add"    on public.fhq_records;
drop policy if exists "own records: change" on public.fhq_records;
create policy "own records: read"   on public.fhq_records for select to authenticated using ((select auth.uid()) = user_id);
create policy "own records: add"    on public.fhq_records for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own records: change" on public.fhq_records for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "own head: read"   on public.fhq_heads;
drop policy if exists "own head: add"    on public.fhq_heads;
drop policy if exists "own head: change" on public.fhq_heads;
create policy "own head: read"   on public.fhq_heads for select to authenticated using ((select auth.uid()) = user_id);
create policy "own head: add"    on public.fhq_heads for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own head: change" on public.fhq_heads for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- there is no delete policy on purpose: the app marks records as deleted, it never removes rows

revoke all on public.fhq_records, public.fhq_heads from anon, public;
revoke all on public.fhq_records, public.fhq_heads from authenticated;
grant select, insert, update on public.fhq_records, public.fhq_heads to authenticated;

-- Save a batch of records in one step (all or nothing). Each item carries the version it is based on ("b").
-- If another device changed the record in the meantime, that item is NOT written: the newer version is returned
-- and the device merges first. Sending the same batch twice can therefore never create duplicates.
create or replace function public.fhq_push(items jsonb, device text default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  me uuid := auth.uid(); s bigint; it jsonb; cur public.fhq_records%rowtype;
  saved jsonb := '[]'::jsonb; conflicts jsonb := '[]'::jsonb; n int := 0;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 500 then raise exception 'items must be a list of at most 500'; end if;
  insert into public.fhq_heads (user_id, seq) values (me, 0) on conflict (user_id) do nothing;
  select h.seq into s from public.fhq_heads h where h.user_id = me for update;   -- one writer at a time per account
  for it in select * from jsonb_array_elements(items) loop
    select * into cur from public.fhq_records r where r.user_id = me and r.k = it->>'k';
    if coalesce(cur.ver, 0) <> coalesce((it->>'b')::bigint, 0) then
      conflicts := conflicts || jsonb_build_object('k', it->>'k', 'ver', coalesce(cur.ver, 0), 'v', cur.v, 'deleted', coalesce(cur.deleted, true), 'ts', coalesce(cur.ts, 0));
    else
      s := s + 1; n := n + 1;
      insert into public.fhq_records (user_id, k, v, deleted, ver, ts, dev, updated_at)
        values (me, it->>'k', it->>'v', coalesce((it->>'d')::boolean, false), s, coalesce((it->>'t')::bigint, 0), device, now())
        on conflict (user_id, k) do update set v = excluded.v, deleted = excluded.deleted, ver = excluded.ver, ts = excluded.ts, dev = excluded.dev, updated_at = excluded.updated_at;
      saved := saved || jsonb_build_object('k', it->>'k', 'ver', s);
    end if;
  end loop;
  if n > 0 then update public.fhq_heads h set seq = s, updated_at = now() where h.user_id = me; end if;
  return jsonb_build_object('seq', s, 'saved', saved, 'conflicts', conflicts);
end $$;

-- Everything that changed after version "after_ver", oldest first
create or replace function public.fhq_pull(after_ver bigint default 0, max_rows int default 400)
returns table (k text, v text, deleted boolean, ver bigint, ts bigint)
language sql stable security invoker set search_path = '' as $$
  select r.k, r.v, r.deleted, r.ver, r.ts from public.fhq_records r
  where r.user_id = auth.uid() and r.ver > after_ver order by r.ver limit least(greatest(max_rows, 1), 400)
$$;

revoke all on function public.fhq_push(jsonb, text), public.fhq_pull(bigint, int) from public, anon;
grant execute on function public.fhq_push(jsonb, text), public.fhq_pull(bigint, int) to authenticated;

-- Private storage: files live in a folder named after the account, and only that account can open it
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('fhq', 'fhq', false, 26214400, array['application/json'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "fhq own files: read"   on storage.objects;
drop policy if exists "fhq own files: add"    on storage.objects;
drop policy if exists "fhq own files: change" on storage.objects;
drop policy if exists "fhq own files: delete" on storage.objects;
create policy "fhq own files: read"   on storage.objects for select to authenticated using (bucket_id = 'fhq' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "fhq own files: add"    on storage.objects for insert to authenticated with check (bucket_id = 'fhq' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "fhq own files: change" on storage.objects for update to authenticated using (bucket_id = 'fhq' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'fhq' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- old versions of a drawing may be removed; backups may not
create policy "fhq own files: delete" on storage.objects for delete to authenticated using (bucket_id = 'fhq' and (storage.foldername(name))[1] = (select auth.uid())::text and (storage.foldername(name))[2] = 'ink');

-- Live updates: open devices are told "something changed" (only the number, not the content)
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'fhq_heads') then
    alter publication supabase_realtime add table public.fhq_heads;
  end if;
end $$;

-- Check: both lines must say "true"
select relname as "table", relrowsecurity as "row level security on" from pg_class where relname in ('fhq_records', 'fhq_heads') and relkind = 'r';
