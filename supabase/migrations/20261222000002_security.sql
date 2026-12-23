-- Row Level Security. Owners reach only their own rows. Anonymous visitors have
-- no table access at all: they go through get_public_survey() / submit_response().

alter table public.profiles enable row level security;
alter table public.surveys enable row level security;
alter table public.questions enable row level security;
alter table public.responses enable row level security;
alter table public.answers enable row level security;

revoke all on public.profiles, public.surveys, public.questions,
  public.responses, public.answers from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant select, delete on public.surveys to authenticated;
grant insert (title, description, theme, settings) on public.surveys to authenticated;
grant update (title, description, status, theme, settings, version)
  on public.surveys to authenticated;
grant select, insert, update, delete on public.questions to authenticated;
-- Responses are written only by submit_response(); owners may read and delete.
grant select, delete on public.responses to authenticated;
grant select on public.answers to authenticated;

create policy "Users read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Users update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Owners read surveys" on public.surveys
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Owners create surveys" on public.surveys
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Owners update surveys" on public.surveys
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Owners delete surveys" on public.surveys
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "Owners manage questions" on public.questions
  for all to authenticated
  using (exists (select 1 from public.surveys s
    where s.id = survey_id and s.user_id = (select auth.uid())))
  with check (exists (select 1 from public.surveys s
    where s.id = survey_id and s.user_id = (select auth.uid())));

create policy "Owners read responses" on public.responses
  for select to authenticated
  using (exists (select 1 from public.surveys s
    where s.id = survey_id and s.user_id = (select auth.uid())));
create policy "Owners delete responses" on public.responses
  for delete to authenticated
  using (exists (select 1 from public.surveys s
    where s.id = survey_id and s.user_id = (select auth.uid())));

create policy "Owners read answers" on public.answers
  for select to authenticated
  using (exists (
    select 1 from public.responses r
    join public.surveys s on s.id = r.survey_id
    where r.id = response_id and s.user_id = (select auth.uid())));

-- ------------------------------------------------- views (respect caller's RLS)

create view public.survey_overview with (security_invoker = true) as
select s.id, s.title, s.description, s.status, s.slug,
  s.created_at, s.updated_at, s.published_at,
  (select count(*) from public.questions q where q.survey_id = s.id)::int as question_count,
  (select count(*) from public.responses r where r.survey_id = s.id)::int as response_count
from public.surveys s;

create view public.response_details with (security_invoker = true) as
select r.id, r.survey_id, r.submitted_at, r.duration_seconds,
  coalesce((select jsonb_object_agg(a.question_id, a.value)
    from public.answers a where a.response_id = r.id), '{}'::jsonb) as answers
from public.responses r;

revoke all on public.survey_overview, public.response_details from anon, authenticated;
grant select on public.survey_overview, public.response_details to authenticated;
