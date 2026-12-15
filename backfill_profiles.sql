-- Backfill profiles for existing users
insert into public.profiles (id, email, role, created_at)
select 
  id, 
  email, 
  coalesce(raw_user_meta_data->>'role', 'user'),
  created_at
from auth.users
on conflict (id) do nothing;
