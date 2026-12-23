-- Owner functions run as the caller, so RLS applies. The two public functions
-- are SECURITY DEFINER and expose exactly one published survey by its slug.

-- Saves survey details and the full question list in one transaction.
create function public.save_survey(
  p_survey_id uuid, p_version integer, p_title text, p_description text,
  p_theme jsonb, p_settings jsonb, p_questions jsonb
) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  v_version integer;
  v_status public.survey_status;
  v_saved integer;
begin
  if jsonb_typeof(p_questions) is distinct from 'array' then
    raise exception 'Questions must be a list' using errcode = '22023';
  end if;

  update public.surveys s
  set title = p_title, description = p_description, theme = p_theme,
      settings = p_settings, version = s.version + 1
  where s.id = p_survey_id and s.version = p_version
  returning s.version, s.status into v_version, v_status;

  if not found then
    if exists (select 1 from public.surveys s where s.id = p_survey_id) then
      raise exception 'Survey was changed elsewhere' using errcode = 'PT409';
    end if;
    raise exception 'Survey not found' using errcode = 'PT404';
  end if;

  if v_status = 'published' and jsonb_array_length(p_questions) = 0 then
    raise exception 'A published survey needs at least one question' using errcode = 'P0001';
  end if;

  delete from public.questions q
  where q.survey_id = p_survey_id
    and q.id not in (select (e ->> 'id')::uuid from jsonb_array_elements(p_questions) e);

  insert into public.questions as q
    (id, survey_id, type, title, description, required, position, config)
  select (e ->> 'id')::uuid, p_survey_id, (e ->> 'type')::public.question_type,
    e ->> 'title', coalesce(e ->> 'description', ''),
    coalesce((e ->> 'required')::boolean, false), (ord - 1)::int,
    coalesce(e -> 'config', '{}'::jsonb)
  from jsonb_array_elements(p_questions) with ordinality as t(e, ord)
  on conflict (id) do update
    set type = excluded.type, title = excluded.title,
        description = excluded.description, required = excluded.required,
        position = excluded.position, config = excluded.config
    where q.survey_id = p_survey_id;

  get diagnostics v_saved = row_count;
  if v_saved <> jsonb_array_length(p_questions) then
    raise exception 'A question belongs to another survey' using errcode = '42501';
  end if;
  return v_version;
end $$;

create function public.duplicate_survey(p_survey_id uuid) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.surveys (title, description, theme, settings)
  select left(s.title, 193) || ' (copy)', s.description, s.theme, s.settings
  from public.surveys s where s.id = p_survey_id
  returning id into v_id;
  if v_id is null then
    raise exception 'Survey not found' using errcode = 'PT404';
  end if;
  insert into public.questions (survey_id, type, title, description, required, position, config)
  select v_id, q.type, q.title, q.description, q.required, q.position, q.config
  from public.questions q where q.survey_id = p_survey_id;
  return v_id;
end $$;

create function public.dashboard_stats() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'total', (select count(*) from public.surveys),
    'published', (select count(*) from public.surveys where status = 'published'),
    'draft', (select count(*) from public.surveys where status = 'draft'),
    'responses', (select count(*) from public.responses),
    'activity', (
      select jsonb_agg(jsonb_build_object('date', d.day, 'count', coalesce(c.n, 0)) order by d.day)
      from (select ((now() at time zone 'utc')::date - i) as day
            from generate_series(0, 29) i) d
      left join (
        select (submitted_at at time zone 'utc')::date as day, count(*) as n
        from public.responses where submitted_at > now() - interval '31 days' group by 1
      ) c on c.day = d.day));
$$;

-- Aggregates are computed in the database, so analytics stay correct however
-- many responses a survey has.
create function public.survey_analytics(p_survey_id uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'total', (select count(*) from public.responses r where r.survey_id = p_survey_id),
    'last_7_days', (select count(*) from public.responses r
      where r.survey_id = p_survey_id and r.submitted_at > now() - interval '7 days'),
    'median_seconds', (select percentile_cont(0.5) within group (order by r.duration_seconds)
      from public.responses r where r.survey_id = p_survey_id),
    'last_response_at', (select max(r.submitted_at) from public.responses r
      where r.survey_id = p_survey_id),
    'activity', (
      select jsonb_agg(jsonb_build_object('date', d.day, 'count', coalesce(c.n, 0)) order by d.day)
      from (select ((now() at time zone 'utc')::date - i) as day
            from generate_series(0, 29) i) d
      left join (
        select (submitted_at at time zone 'utc')::date as day, count(*) as n
        from public.responses
        where survey_id = p_survey_id and submitted_at > now() - interval '31 days' group by 1
      ) c on c.day = d.day),
    'questions', coalesce((
      select jsonb_object_agg(q.id, jsonb_build_object(
        'answered', (select count(*) from public.answers a where a.question_id = q.id),
        'counts', case when q.type not in ('short_text', 'long_text', 'email', 'date', 'number') then
          coalesce((select jsonb_object_agg(x.k, x.n) from (
            select e.k, count(*) as n
            from public.answers a
            cross join lateral jsonb_array_elements_text(
              case jsonb_typeof(a.value) when 'array' then a.value
                else jsonb_build_array(a.value) end) as e(k)
            where a.question_id = q.id group by e.k) x), '{}'::jsonb) end,
        'average', case when q.type in ('rating', 'linear_scale', 'number') then
          (select avg((a.value #>> '{}')::numeric) from public.answers a
           where a.question_id = q.id and jsonb_typeof(a.value) = 'number') end,
        'min', case when q.type = 'number' then
          (select min((a.value #>> '{}')::numeric) from public.answers a
           where a.question_id = q.id and jsonb_typeof(a.value) = 'number') end,
        'max', case when q.type = 'number' then
          (select max((a.value #>> '{}')::numeric) from public.answers a
           where a.question_id = q.id and jsonb_typeof(a.value) = 'number') end,
        'recent', case when q.type in ('short_text', 'long_text', 'email', 'date', 'number') then
          coalesce((select jsonb_agg(t.v) from (
            select a.value #>> '{}' as v from public.answers a
            join public.responses r on r.id = a.response_id
            where a.question_id = q.id order by r.submitted_at desc limit 10) t), '[]'::jsonb) end
      )) from public.questions q where q.survey_id = p_survey_id), '{}'::jsonb));
$$;

-- ------------------------------------------------------------ public access

create function public.get_public_survey(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'title', s.title, 'description', s.description, 'slug', s.slug,
    'theme', s.theme, 'settings', s.settings,
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'type', q.type, 'title', q.title, 'description', q.description,
        'required', q.required, 'config', q.config) order by q.position)
      from public.questions q where q.survey_id = s.id), '[]'::jsonb))
  from public.surveys s where s.slug = p_slug and s.status = 'published';
$$;

-- True when p_value is an acceptable, non-empty answer for the question.
create function public.is_valid_answer(
  p_type public.question_type, p_config jsonb, p_value jsonb
) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  v_kind text := jsonb_typeof(p_value);
  v_text text := p_value #>> '{}';
  v_num numeric;
  v_count integer;
begin
  case p_type
    when 'short_text' then
      return v_kind = 'string' and char_length(v_text) <= 500;
    when 'long_text' then
      return v_kind = 'string' and char_length(v_text) <= 5000;
    when 'email' then
      return v_kind = 'string' and char_length(v_text) <= 254
        and v_text ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$';
    when 'date' then
      if v_kind <> 'string' or v_text !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then return false; end if;
      begin
        perform v_text::date;
        return true;
      exception when others then return false;
      end;
    when 'yes_no' then
      return v_kind = 'boolean';
    when 'number', 'rating', 'linear_scale' then
      if v_kind <> 'number' then return false; end if;
      v_num := v_text::numeric;
      if p_type = 'number' then
        return abs(v_num) <= 1e15
          and v_num >= coalesce((p_config ->> 'min')::numeric, v_num)
          and v_num <= coalesce((p_config ->> 'max')::numeric, v_num);
      elsif p_type = 'rating' then
        return v_num = trunc(v_num) and v_num between 1 and coalesce((p_config ->> 'max')::numeric, 5);
      end if;
      return v_num = trunc(v_num)
        and v_num between coalesce((p_config ->> 'min')::numeric, 0)
                      and coalesce((p_config ->> 'max')::numeric, 10);
    when 'single_choice', 'dropdown' then
      return v_kind = 'string' and exists (
        select 1 from jsonb_array_elements(p_config -> 'options') o where o ->> 'id' = v_text);
    when 'multiple_choice' then
      if v_kind <> 'array' then return false; end if;
      v_count := jsonb_array_length(p_value);
      return v_count > 0
        and v_count = (select count(distinct o ->> 'id')
          from jsonb_array_elements(p_config -> 'options') o
          where p_value ? (o ->> 'id'));
  end case;
end $$;

-- Validates and stores one response atomically. p_response_id is generated by
-- the browser, so retrying after a lost connection never stores a duplicate.
create function public.submit_response(
  p_slug text, p_response_id uuid, p_answers jsonb, p_duration_seconds integer default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_survey_id uuid;
  v_inserted uuid;
  q record;
  v_value jsonb;
begin
  if jsonb_typeof(p_answers) is distinct from 'object'
     or p_response_id is null or pg_column_size(p_answers) > 500000 then
    raise exception 'Invalid submission' using errcode = '22023';
  end if;

  -- Share lock: the survey cannot be unpublished or edited mid-submission.
  select s.id into v_survey_id from public.surveys s
  where s.slug = p_slug and s.status = 'published' for share;
  if v_survey_id is null then
    raise exception 'Survey is not accepting responses' using errcode = 'PT404';
  end if;

  insert into public.responses (id, survey_id, duration_seconds)
  values (p_response_id, v_survey_id, least(greatest(p_duration_seconds, 0), 86400))
  on conflict (id) do nothing returning id into v_inserted;
  if v_inserted is null then return; end if;

  for q in select * from public.questions where survey_id = v_survey_id order by position loop
    v_value := p_answers -> q.id::text;
    if v_value is null or v_value in ('null'::jsonb, '[]'::jsonb)
       or (jsonb_typeof(v_value) = 'string' and btrim(v_value #>> '{}') = '') then
      if q.required then
        raise exception 'A required question is unanswered' using errcode = '22023', detail = q.id::text;
      end if;
      continue;
    end if;
    if not public.is_valid_answer(q.type, q.config, v_value) then
      raise exception 'An answer is not valid' using errcode = '22023', detail = q.id::text;
    end if;
    insert into public.answers (response_id, question_id, value)
    values (p_response_id, q.id, v_value);
  end loop;

  if not exists (select 1 from public.answers where response_id = p_response_id) then
    raise exception 'Answer at least one question' using errcode = '22023';
  end if;
end $$;

-- ------------------------------------------------------------------ grants

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function
  public.save_survey(uuid, integer, text, text, jsonb, jsonb, jsonb),
  public.duplicate_survey(uuid), public.dashboard_stats(), public.survey_analytics(uuid)
  to authenticated;
grant execute on function
  public.get_public_survey(text), public.submit_response(text, uuid, jsonb, integer)
  to anon, authenticated;
