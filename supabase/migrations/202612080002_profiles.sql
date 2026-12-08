begin;

alter table public.study_members
  add column avatar integer check (avatar between 0 and 3);

create function public.study_member_avatar()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_avatar jsonb;
begin
  select raw_user_meta_data->'avatar' into v_avatar from auth.users where id = new.user_id;
  if v_avatar in ('0'::jsonb, '1'::jsonb, '2'::jsonb, '3'::jsonb) then
    new.avatar := v_avatar::text::integer;
  end if;
  return new;
end;
$$;

create trigger study_member_avatar_before_insert
  before insert on public.study_members
  for each row execute function public.study_member_avatar();

create function public.save_study_profile(p_name text, p_avatar integer)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_name is null or length(btrim(p_name)) not between 1 and 20
    or p_avatar is null or p_avatar not between 0 and 3 then
    raise exception 'Choose an orange and enter a name between 1 and 20 characters.';
  end if;
  -- Match the lock order of group operations, including concurrent profile saves.
  perform id from public.study_groups
    where id in (select group_id from public.study_members where user_id = v_user)
    order by id for update;
  update auth.users set raw_user_meta_data =
    coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('name', btrim(p_name), 'avatar', p_avatar)
    where id = v_user;
  update public.study_members set name = btrim(p_name), avatar = p_avatar where user_id = v_user;
  update public.study_groups set revision = revision + 1
    where id in (select group_id from public.study_members where user_id = v_user);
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
      'people', (select jsonb_agg(jsonb_build_object('id', m.user_id, 'name', m.name, 'avatar', m.avatar)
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

revoke all on function public.study_member_avatar() from public, anon, authenticated;
revoke all on function public.save_study_profile(text, integer) from public, anon;
grant execute on function public.save_study_profile(text, integer) to authenticated;

commit;
