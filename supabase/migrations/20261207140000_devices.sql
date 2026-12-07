begin;

set local lock_timeout = '5s';
set local statement_timeout = '60s';

create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  platform text not null check (platform in ('mac', 'windows', 'linux')),
  state text not null default 'pending' check (state in ('pending', 'approved', 'revoked')),
  secret_hash text not null check (char_length(secret_hash) = 64),
  known_projects uuid[] not null default '{}' check (cardinality(known_projects) <= 200),
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  revoked_at timestamptz,
  last_seen_at timestamptz
);

create index if not exists devices_user_idx on public.devices (user_id);
create index if not exists devices_org_idx on public.devices (org_id);

create table if not exists public.device_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  device_id uuid not null references public.devices (id) on delete cascade,
  project_id uuid not null references public.team_projects (id) on delete cascade,
  state text not null default 'queued' check (state in ('queued', 'ready', 'failed', 'expired')),
  session_id text check (char_length(session_id) <= 64),
  failure text check (char_length(failure) <= 200),
  created_at timestamptz not null default now(),
  answered_at timestamptz
);

create index if not exists device_requests_device_state_idx on public.device_requests (device_id, state);
create index if not exists device_requests_user_created_idx on public.device_requests (user_id, created_at desc);
create index if not exists device_requests_org_idx on public.device_requests (org_id);
create index if not exists device_requests_project_idx on public.device_requests (project_id);

alter table public.devices enable row level security;
alter table public.device_requests enable row level security;

create policy devices_owner_read on public.devices for select
  using (user_id = auth.uid() and org_id in (select public.auth_org_ids()));
create policy devices_owner_insert on public.devices for insert
  with check (user_id = auth.uid() and org_id in (select public.auth_org_ids()) and state = 'pending');
create policy devices_owner_update on public.devices for update
  using (user_id = auth.uid() and org_id in (select public.auth_org_ids()))
  with check (user_id = auth.uid() and org_id in (select public.auth_org_ids()));

create policy device_requests_owner_read on public.device_requests for select
  using (user_id = auth.uid() and org_id in (select public.auth_org_ids()));
create policy device_requests_owner_insert on public.device_requests for insert
  with check (user_id = auth.uid() and org_id in (select public.auth_org_ids()) and state = 'queued');
create policy device_requests_owner_update on public.device_requests for update
  using (user_id = auth.uid() and org_id in (select public.auth_org_ids()))
  with check (user_id = auth.uid() and org_id in (select public.auth_org_ids()));

create or replace function public.devices_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.user_id is distinct from old.user_id
     or new.org_id is distinct from old.org_id
     or new.secret_hash is distinct from old.secret_hash then
    raise exception 'device identity is immutable';
  end if;
  if new.state is distinct from old.state
     and not (new.state = 'revoked' and old.state in ('pending', 'approved'))
     and coalesce(current_setting('feega.approving', true), '') <> new.id::text then
    raise exception 'device state changes only through approve_device or revoke';
  end if;
  return new;
end $$;

create trigger devices_guard before update on public.devices
  for each row execute function public.devices_guard();

create or replace function public.approve_device(p_id uuid, p_secret_hash text) returns boolean
language plpgsql security invoker set search_path = public as $$
begin
  perform set_config('feega.approving', p_id::text, true);
  update public.devices
     set state = 'approved', approved_at = now()
   where id = p_id and state = 'pending'
     and secret_hash = p_secret_hash;
  return found;
end $$;

revoke all on function public.approve_device(uuid, text) from public, anon;
grant execute on function public.approve_device(uuid, text) to authenticated;

commit;
