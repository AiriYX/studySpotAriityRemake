begin;

create table public.study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 40),
  owner_id uuid not null references auth.users(id) on delete cascade,
  invite_token uuid not null unique default gen_random_uuid(),
  revision bigint not null default 0,
  decided jsonb,
  created_at timestamptz not null default now()
);

create table public.study_members (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 20),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index study_members_user_id on public.study_members(user_id);

create table public.study_availability (
  group_id uuid not null,
  user_id uuid not null,
  slots text[] not null default '{}',
  primary key (group_id, user_id),
  foreign key (group_id, user_id) references public.study_members(group_id, user_id) on delete cascade
);

create table public.study_spots (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  id text not null check (length(id) between 1 and 60),
  name text not null check (length(btrim(name)) between 1 and 60),
  kind text not null check (kind in ('Library', 'Café', 'Outdoors', 'Other')),
  lat double precision not null check (lat between -85 and 85),
  lng double precision not null check (lng between -180 and 180),
  custom boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (group_id, id)
);

create table public.study_votes (
  group_id uuid not null,
  spot_id text not null,
  user_id uuid not null,
  primary key (group_id, spot_id, user_id),
  foreign key (group_id, spot_id) references public.study_spots(group_id, id) on delete cascade,
  foreign key (group_id, user_id) references public.study_members(group_id, user_id) on delete cascade
);

create function public.is_study_member(p_group uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.study_members where group_id = p_group and user_id = auth.uid()
  );
$$;

alter table public.study_groups enable row level security;
alter table public.study_members enable row level security;
alter table public.study_availability enable row level security;
alter table public.study_spots enable row level security;
alter table public.study_votes enable row level security;

create policy member_read on public.study_groups for select to authenticated
  using (public.is_study_member(id));
create policy member_read on public.study_members for select to authenticated
  using (public.is_study_member(group_id));
create policy member_read on public.study_availability for select to authenticated
  using (public.is_study_member(group_id));
create policy member_read on public.study_spots for select to authenticated
  using (public.is_study_member(group_id));
create policy member_read on public.study_votes for select to authenticated
  using (public.is_study_member(group_id));

revoke all on public.study_groups, public.study_members, public.study_availability,
  public.study_spots, public.study_votes from anon, authenticated;
grant select on public.study_groups, public.study_members, public.study_availability,
  public.study_spots, public.study_votes to authenticated;

create function public.create_study_group(p_name text default 'Study group')
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_group uuid;
  v_name text;
begin
  if v_user is null then raise exception 'Sign in first.'; end if;
  -- Serialize group creation per user so simultaneous tabs cannot exceed the limit.
  perform 1 from auth.users where id = v_user for update;
  if (select count(*) from public.study_groups where owner_id = v_user) >= 20 then
    raise exception 'You can own up to 20 groups.';
  end if;
  select left(coalesce(nullif(btrim(raw_user_meta_data->>'name'), ''), 'You'), 20)
    into v_name from auth.users where id = v_user;
  insert into public.study_groups(name, owner_id) values (btrim(p_name), v_user)
    returning id into v_group;
  insert into public.study_members(group_id, user_id, name) values (v_group, v_user, v_name);
  insert into public.study_spots(group_id, id, name, kind, lat, lng, custom) values
    (v_group, 'cohen', 'City College Library', 'Library', 40.8196, -73.95, false),
    (v_group, 'cafeone', 'Café One', 'Café', 40.8221, -73.94967, false),
    (v_group, 'grange', 'Hamilton Grange Library', 'Library', 40.82571, -73.948, false),
    (v_group, 'bruce', 'George Bruce Library', 'Library', 40.81385, -73.95699, false),
    (v_group, 'park', 'St. Nicholas Park', 'Outdoors', 40.8172, -73.9486, false);
  return v_group;
end;
$$;

create function public.list_study_groups()
returns table (id uuid, name text, owner_id uuid)
language sql stable security definer set search_path = ''
as $$
  select g.id, g.name, g.owner_id from public.study_groups g
    join public.study_members m on m.group_id = g.id
    where m.user_id = auth.uid() order by g.created_at, g.id;
$$;

create function public.join_study_group(p_token uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_group uuid;
  v_name text;
begin
  if v_user is null then raise exception 'Sign in first.'; end if;
  select id into v_group from public.study_groups where invite_token = p_token for update;
  if v_group is null then raise exception 'This invitation is no longer valid.'; end if;
  if public.is_study_member(v_group) then return v_group; end if;
  if (select count(*) from public.study_members where group_id = v_group) >= 8 then
    raise exception 'This group already has eight people.';
  end if;
  select left(coalesce(nullif(btrim(raw_user_meta_data->>'name'), ''), 'You'), 20)
    into v_name from auth.users where id = v_user;
  insert into public.study_members(group_id, user_id, name) values (v_group, v_user, v_name);
  update public.study_groups set revision = revision + 1 where id = v_group;
  return v_group;
end;
$$;

create function public.get_study_plan(p_group uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not public.is_study_member(p_group) then
    raise exception 'You do not belong to this group.' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'id', g.id, 'ownerId', g.owner_id, 'inviteToken', g.invite_token,
    'plan', jsonb_build_object(
      'group', g.name, 'sample', false,
      'people', (select jsonb_agg(jsonb_build_object('id', m.user_id, 'name', m.name)
        order by m.joined_at, m.user_id) from public.study_members m where m.group_id = g.id),
      'spots', coalesce((select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'kind', s.kind, 'lat', s.lat, 'lng', s.lng, 'custom', s.custom
      ) order by s.custom desc, s.created_at desc, s.id) from public.study_spots s where s.group_id = g.id), '[]'::jsonb),
      'free', coalesce((select jsonb_object_agg(a.user_id::text, to_jsonb(a.slots))
        from public.study_availability a where a.group_id = g.id), '{}'::jsonb),
      'votes', coalesce((select jsonb_object_agg(v.spot_id, v.people) from (
        select spot_id, jsonb_agg(user_id order by user_id) as people
        from public.study_votes where group_id = g.id group by spot_id
      ) v), '{}'::jsonb),
      'decided', g.decided
    )
  ) into v_result from public.study_groups g where g.id = p_group;
  return v_result;
end;
$$;

create function public.change_study_plan(p_group uuid, p_action text, p_data jsonb default '{}')
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_group public.study_groups;
  v_slots text[];
  v_slot text;
  v_spot jsonb;
  v_day date;
  v_hour integer;
  v_len integer;
  v_who jsonb;
begin
  -- One group-level lock makes toggles and changes atomic without replacing anyone else's data.
  select * into v_group from public.study_groups where id = p_group for update;
  if v_user is null or not public.is_study_member(p_group) then
    raise exception 'You do not belong to this group.' using errcode = '42501';
  end if;
  if p_action in ('mark-slots', 'set-free') then
    if jsonb_typeof(p_data->'slots') is distinct from 'array'
      or jsonb_array_length(p_data->'slots') > 5000 then
      raise exception 'Invalid availability.';
    end if;
    select coalesce(array_agg(distinct value), '{}') into v_slots
      from jsonb_array_elements_text(p_data->'slots');
    foreach v_slot in array v_slots loop
      if v_slot is null or v_slot !~ '^\d{4}-\d{2}-\d{2}@(9|1[0-9]|2[01])$' then
        raise exception 'Invalid calendar hour.';
      end if;
      perform split_part(v_slot, '@', 1)::date;
    end loop;
    if p_action = 'mark-slots' then
      if jsonb_typeof(p_data->'isFree') is distinct from 'boolean' then
        raise exception 'Choose free or busy.';
      end if;
      select coalesce(array_agg(distinct slot), '{}') into v_slots from (
        select unnest(a.slots) as slot from public.study_availability a
          where a.group_id = p_group and a.user_id = v_user
        union
        select unnest(v_slots) where (p_data->>'isFree')::boolean
      ) all_slots where (p_data->>'isFree')::boolean or not (slot = any(v_slots));
    end if;
    if cardinality(v_slots) > 5000 then raise exception 'Too many calendar hours.'; end if;
    insert into public.study_availability(group_id, user_id, slots) values (p_group, v_user, v_slots)
      on conflict (group_id, user_id) do update set slots = excluded.slots;
  elsif p_action = 'toggle-vote' then
    if not exists (select 1 from public.study_spots where group_id = p_group and id = p_data->>'spotId') then
      raise exception 'This spot is no longer in the group.';
    end if;
    delete from public.study_votes where group_id = p_group and spot_id = p_data->>'spotId' and user_id = v_user;
    if not found then
      insert into public.study_votes(group_id, spot_id, user_id) values (p_group, p_data->>'spotId', v_user);
    end if;
  elsif p_action = 'add-spot' then
    if (select count(*) from public.study_spots where group_id = p_group) >= 40 then
      raise exception 'A group can have up to 40 spots.';
    end if;
    insert into public.study_spots(group_id, id, name, kind, lat, lng)
      values (p_group, p_data->>'id', btrim(p_data->>'name'), p_data->>'kind',
        (p_data->>'lat')::double precision, (p_data->>'lng')::double precision);
    insert into public.study_votes(group_id, spot_id, user_id) values (p_group, p_data->>'id', v_user);
  elsif p_action = 'remove-spot' then
    delete from public.study_spots where group_id = p_group and id = p_data->>'spotId';
  elsif p_action = 'confirm' then
    v_day := (p_data->>'day')::date;
    v_hour := (p_data->>'hour')::integer;
    v_len := (p_data->>'len')::integer;
    if v_day is null or v_hour is null or v_len is null or v_hour < 9
      or v_len not in (1, 2, 3) or v_hour + v_len > 22 then
      raise exception 'Invalid session time.';
    end if;
    select jsonb_build_object('id', id, 'name', name, 'kind', kind, 'lat', lat, 'lng', lng, 'custom', custom)
      into v_spot from public.study_spots where group_id = p_group and id = p_data->>'spotId';
    if v_spot is null then raise exception 'Choose a spot in this group.'; end if;
    select coalesce(jsonb_agg(a.user_id order by a.user_id), '[]'::jsonb) into v_who
      from public.study_availability a where a.group_id = p_group and not exists (
        select 1 from generate_series(v_hour, v_hour + v_len - 1) h
          where not ((v_day::text || '@' || h::text) = any(a.slots))
      );
    update public.study_groups set decided = jsonb_build_object(
      'day', v_day::text, 'hour', v_hour, 'len', v_len, 'spot', v_spot, 'who', v_who
    ) where id = p_group;
  elsif p_action = 'reopen' then
    update public.study_groups set decided = null where id = p_group;
  elsif p_action = 'rename-self' then
    update public.study_members set name = btrim(p_data->>'name') where group_id = p_group and user_id = v_user;
  elsif p_action = 'remove-member' then
    if v_group.owner_id <> v_user or (p_data->>'userId')::uuid = v_group.owner_id then
      raise exception 'Only the owner can remove other members.' using errcode = '42501';
    end if;
    delete from public.study_members where group_id = p_group and user_id = (p_data->>'userId')::uuid;
    update public.study_groups set decided = null where id = p_group;
  elsif p_action = 'rename-group' then
    if v_group.owner_id <> v_user then raise exception 'Only the owner can rename this group.'; end if;
    update public.study_groups set name = btrim(p_data->>'name') where id = p_group;
  elsif p_action = 'rotate-invite' then
    if v_group.owner_id <> v_user then raise exception 'Only the owner can reset the invitation.'; end if;
    update public.study_groups set invite_token = gen_random_uuid() where id = p_group;
  else
    raise exception 'Unknown plan change.';
  end if;
  update public.study_groups set revision = revision + 1 where id = p_group;
end;
$$;

revoke all on function public.is_study_member(uuid),
  public.create_study_group(text), public.list_study_groups(), public.join_study_group(uuid),
  public.get_study_plan(uuid), public.change_study_plan(uuid, text, jsonb) from public, anon;
grant execute on function public.is_study_member(uuid),
  public.create_study_group(text), public.list_study_groups(), public.join_study_group(uuid),
  public.get_study_plan(uuid), public.change_study_plan(uuid, text, jsonb) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.study_groups;
  end if;
end;
$$;

commit;
