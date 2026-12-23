-- Survey Builder: tables, constraints, indexes, triggers.

create type public.survey_status as enum ('draft', 'published');

create type public.question_type as enum (
  'short_text', 'long_text', 'email', 'number', 'date',
  'single_choice', 'multiple_choice', 'dropdown',
  'rating', 'linear_scale', 'yes_no'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.surveys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default 'Untitled survey' check (char_length(title) <= 200),
  description text not null default '' check (char_length(description) <= 2000),
  status public.survey_status not null default 'draft',
  -- Unguessable public identifier: published surveys are reachable only by link.
  slug text not null unique
    default substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)
    check (slug ~ '^[a-z0-9]{8,32}$'),
  theme jsonb not null default '{}'::jsonb check (jsonb_typeof(theme) = 'object'),
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  -- Incremented by save_survey(); stops two open editors overwriting each other.
  version integer not null default 1,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index surveys_user_updated_idx on public.surveys (user_id, updated_at desc);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys (id) on delete cascade,
  type public.question_type not null,
  title text not null default '' check (char_length(title) <= 500),
  description text not null default '' check (char_length(description) <= 1000),
  required boolean not null default false,
  position integer not null check (position >= 0),
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index questions_survey_position_idx on public.questions (survey_id, position);

create table public.responses (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys (id) on delete cascade,
  duration_seconds integer check (duration_seconds between 0 and 86400),
  submitted_at timestamptz not null default now()
);

create index responses_survey_submitted_idx
  on public.responses (survey_id, submitted_at desc, id);

create table public.answers (
  response_id uuid not null references public.responses (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  value jsonb not null,
  primary key (response_id, question_id)
);

create index answers_question_idx on public.answers (question_id);

-- ---------------------------------------------------------------- triggers

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger surveys_updated_at before update on public.surveys
  for each row execute function public.set_updated_at();
create trigger questions_updated_at before update on public.questions
  for each row execute function public.set_updated_at();

-- Every new auth user gets a profile.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- A survey can only go live once it has at least one question.
create function public.check_survey_publish() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'published' and old.status <> 'published' then
    if not exists (select 1 from public.questions q where q.survey_id = new.id) then
      raise exception 'Add at least one question before publishing' using errcode = 'P0001';
    end if;
    new.published_at := now();
  end if;
  return new;
end $$;

create trigger surveys_check_publish before update of status on public.surveys
  for each row execute function public.check_survey_publish();
