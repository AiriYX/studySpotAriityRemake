begin;

-- Lets a countdown be a Project too.
alter table public.study_due_items drop constraint study_due_items_kind_check;
alter table public.study_due_items add constraint study_due_items_kind_check
  check (kind in ('Exam', 'Quiz', 'Assignment', 'Project'));

commit;
