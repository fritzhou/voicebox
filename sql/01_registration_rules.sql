-- VoiceBox: enforce school email + Student ID at the database (cannot be bypassed from the browser).
-- Run once in Supabase Dashboard > SQL Editor.

create or replace function public.enforce_registration_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  sid text;
begin
  new.email := lower(trim(new.email));

  if new.email !~ '^[^[:space:]@]+@lccdo\.edu\.ph$' then
    raise exception 'Please use your official Lourdes College email address (@lccdo.edu.ph) to create an account.';
  end if;

  sid := coalesce(new.raw_user_meta_data->>'student_id', '');
  if sid !~ '^S[0-9]{2}-[0-9]{4}$' then
    raise exception 'Student ID must look like S25-0001.';
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_registration_rules on auth.users;
create trigger enforce_registration_rules
  before insert on auth.users
  for each row execute function public.enforce_registration_rules();

-- Optional (only if you want 1 Student ID = 1 account at DB level and profiles.student_id exists):
-- create unique index if not exists profiles_student_id_key on public.profiles (student_id);
