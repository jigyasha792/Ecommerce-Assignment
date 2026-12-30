-- MoodMart Phase 3: Server-side content safety triggers (PLAN.md Section 10)
-- Run once in the Supabase SQL Editor after schema.sql.
-- Does NOT alter any tables or columns.

create or replace function public.enforce_content_safety(p_text text)
returns void
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_clean text := coalesce(p_text, '');
  v_digits text;
begin
  -- 1. Self-harm / crisis detection (never publish)
  if v_clean ~* '\m(kill\s+myself|end\s+my\s+life|want\s+to\s+die|wanna\s+die|suicid(e|al)|self[\s-]?harm|cut\s+myself|hurt\s+myself|don''?t\s+want\s+to\s+live|no\s+reason\s+to\s+live|better\s+off\s+dead|overdose)\M' then
    raise exception 'CRISIS_SUPPORT: Please reach out to someone you trust or local emergency services.';
  end if;

  -- 2. Block email addresses
  if v_clean ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}' then
    raise exception 'Email addresses are not allowed for your privacy.';
  end if;

  -- 3. Block links / URLs
  if v_clean ~* '(https?://\S+|www\.\S+|\m[a-z0-9-]+\.(com|net|org|np|io|co|me|ly|gg|xyz|app|dev|info|biz)(/\S*)?)' then
    raise exception 'Links and website addresses are not allowed for safety.';
  end if;

  -- 4. Block phone numbers (7 or more consecutive digits allowing separators)
  if v_clean ~ '(\+?[0-9][0-9\s\-\.\(\)]{6,}[0-9])' then
    v_digits := regexp_replace(substring(v_clean from '(\+?[0-9][0-9\s\-\.\(\)]{6,}[0-9])'), '[^0-9]', '', 'g');
    if char_length(v_digits) >= 7 then
      raise exception 'Phone numbers are not allowed for your privacy.';
    end if;
  end if;
end;
$$;

create or replace function public.check_mood_post_safety()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.enforce_content_safety(new.message);
  return new;
end;
$$;

create or replace function public.check_recommendation_safety()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.enforce_content_safety(new.note);
  return new;
end;
$$;

drop trigger if exists trg_mood_posts_safety on public.mood_posts;
create trigger trg_mood_posts_safety
  before insert or update of message on public.mood_posts
  for each row execute function public.check_mood_post_safety();

drop trigger if exists trg_recommendations_safety on public.recommendations;
create trigger trg_recommendations_safety
  before insert or update of note on public.recommendations
  for each row execute function public.check_recommendation_safety();
