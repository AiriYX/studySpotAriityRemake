begin;

alter table public.study_members
  add column bio text not null default '' check (length(bio) <= 300);

create or replace function public.study_member_avatar()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_metadata jsonb;
begin
  select raw_user_meta_data into v_metadata from auth.users where id = new.user_id;
  if v_metadata->'avatar' in ('0'::jsonb, '1'::jsonb, '2'::jsonb, '3'::jsonb) then
    new.avatar := (v_metadata->>'avatar')::integer;
  end if;
  new.bio := left(coalesce(v_metadata->>'bio', ''), 300);
  return new;
end;
$$;

create function public.save_study_profile(p_name text, p_avatar integer, p_bio text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if p_bio is null or length(btrim(p_bio)) > 300 then
    raise exception 'Keep your bio to 300 characters or fewer.';
  end if;
  perform public.save_study_profile(p_name, p_avatar);
  update auth.users set raw_user_meta_data =
    raw_user_meta_data || jsonb_build_object('bio', btrim(p_bio)) where id = auth.uid();
  update public.study_members set bio = btrim(p_bio) where user_id = auth.uid();
end;
$$;

create or replace function public.get_study_plan(p_group uuid)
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
      'group', g.name,
      'people', (select jsonb_agg(jsonb_build_object(
        'id', m.user_id, 'name', m.name, 'avatar', m.avatar, 'bio', m.bio
      ) order by m.joined_at, m.user_id) from public.study_members m where m.group_id = g.id),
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

create table public.study_session_history (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  participants uuid[] not null,
  primary key (group_id, starts_at)
);

alter table public.study_session_history enable row level security;
revoke all on public.study_session_history from anon, authenticated;
create index study_session_history_participants on public.study_session_history using gin (participants);

create function public.remember_study_session()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_start timestamptz;
begin
  if new.decided is not distinct from old.decided then return new; end if;
  -- Reopening or replacing a plan cancels its unfinished session, not its past sessions.
  if old.decided is not null then
    delete from public.study_session_history where group_id = new.id
      and starts_at = ((old.decided->>'day')::date + make_interval(hours => (old.decided->>'hour')::integer))
        at time zone 'America/New_York'
      and ends_at > now();
  end if;
  if new.decided is not null then
    v_start := ((new.decided->>'day')::date + make_interval(hours => (new.decided->>'hour')::integer))
      at time zone 'America/New_York';
    insert into public.study_session_history(group_id, starts_at, ends_at, participants)
      values (new.id, v_start, v_start + make_interval(hours => (new.decided->>'len')::integer),
        array(select value::uuid from jsonb_array_elements_text(new.decided->'who')))
      on conflict (group_id, starts_at) do nothing;
  end if;
  return new;
end;
$$;

create trigger remember_study_session_after_update
  after update of decided on public.study_groups
  for each row execute function public.remember_study_session();

insert into public.study_session_history(group_id, starts_at, ends_at, participants)
select id,
  ((decided->>'day')::date + make_interval(hours => (decided->>'hour')::integer)) at time zone 'America/New_York',
  ((decided->>'day')::date + make_interval(hours => (decided->>'hour')::integer + (decided->>'len')::integer))
    at time zone 'America/New_York',
  array(select value::uuid from jsonb_array_elements_text(decided->'who'))
from public.study_groups where decided is not null;

create function public.list_my_study_partners()
returns table (id uuid, name text, avatar integer, sessions bigint)
language sql stable security definer set search_path = ''
as $$
  select u.id,
    left(coalesce(nullif(btrim(u.raw_user_meta_data->>'name'), ''), 'Study buddy'), 20),
    case when u.raw_user_meta_data->'avatar' in ('0'::jsonb, '1'::jsonb, '2'::jsonb, '3'::jsonb)
      then (u.raw_user_meta_data->>'avatar')::integer end,
    count(*)
  from public.study_session_history h
  cross join lateral unnest(h.participants) as partner(user_id)
  join auth.users u on u.id = partner.user_id
  where auth.uid() = any(h.participants) and h.ends_at <= now() and u.id <> auth.uid()
  group by u.id
  order by count(*) desc, 2, u.id
  limit 10;
$$;

revoke all on function public.remember_study_session() from public, anon, authenticated;
revoke all on function public.save_study_profile(text, integer, text),
  public.list_my_study_partners() from public, anon;
grant execute on function public.save_study_profile(text, integer, text),
  public.list_my_study_partners() to authenticated;

commit;
