begin;

create table if not exists public.ikhtabirni_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  version bigint not null check (version > 0),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.ikhtabirni_snapshots enable row level security;

revoke all on table public.ikhtabirni_snapshots from public, anon, authenticated;
grant select on table public.ikhtabirni_snapshots to authenticated;

drop policy if exists "read own quiz snapshot" on public.ikhtabirni_snapshots;
create policy "read own quiz snapshot"
  on public.ikhtabirni_snapshots for select
  to authenticated
  using (user_id = (select auth.uid()));

-- RLS protects reads. This RPC is the only write path granted to app users.
create or replace function public.ikhtabirni_write_snapshot(
  expected_version bigint,
  new_snapshot jsonb
)
returns table (version bigint, snapshot jsonb, updated_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null then
    raise sqlstate 'PT401' using message = 'AUTHENTICATION_REQUIRED';
  end if;
  if expected_version is null or expected_version < 0
    or new_snapshot is null or jsonb_typeof(new_snapshot) <> 'object' then
    raise sqlstate 'PT400' using message = 'INVALID_SNAPSHOT';
  end if;

  if expected_version = 0 then
    return query
      insert into public.ikhtabirni_snapshots as saved (user_id, version, snapshot)
      values (owner_id, 1, new_snapshot)
      on conflict (user_id) do nothing
      returning saved.version, saved.snapshot, saved.updated_at;
  else
    return query
      update public.ikhtabirni_snapshots as saved
      set version = saved.version + 1, snapshot = new_snapshot, updated_at = clock_timestamp()
      where saved.user_id = owner_id and saved.version = expected_version
      returning saved.version, saved.snapshot, saved.updated_at;
  end if;

  if not found then
    raise sqlstate 'PT409' using message = 'SNAPSHOT_VERSION_CONFLICT';
  end if;
end;
$$;

revoke all on function public.ikhtabirni_write_snapshot(bigint, jsonb) from public, anon, authenticated;
grant execute on function public.ikhtabirni_write_snapshot(bigint, jsonb) to authenticated;

commit;
