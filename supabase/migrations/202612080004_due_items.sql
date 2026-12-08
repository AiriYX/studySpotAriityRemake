begin;

create table public.study_due_items (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null default gen_random_uuid()::text check (length(id) between 1 and 60),
  title text not null check (length(btrim(title)) between 1 and 60),
  kind text not null check (kind in ('Exam', 'Quiz', 'Assignment')),
  day date not null,
  primary key (user_id, id)
);

alter table public.study_due_items enable row level security;

create policy own_read on public.study_due_items for select to authenticated
  using (user_id = (select auth.uid()));
create policy own_insert on public.study_due_items for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy own_delete on public.study_due_items for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.study_due_items from anon, authenticated;
grant select, insert, delete on public.study_due_items to authenticated;

commit;
