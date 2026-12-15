-- 1. Fix the table structure (Add 'role' if missing)
alter table public.profiles 
add column if not exists role text default 'user';

-- 2. Update the Trigger Function (to ensure it inserts 'role' correctly)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'role', 'user'))
  on conflict (id) do update set
    role = excluded.role,
    email = excluded.email;
  return new;
end;
$$ language plpgsql security definer;

-- 3. Backfill existing users (Retry)
insert into public.profiles (id, email, role, created_at)
select 
  id, 
  email, 
  coalesce(raw_user_meta_data->>'role', 'user'),
  created_at
from auth.users
on conflict (id) do update set
  role = excluded.role;
