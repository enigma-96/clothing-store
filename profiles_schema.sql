-- Create a public profiles table to verify user roles
create table if not exists public.profiles (
  id uuid references auth.users not null primary key,
  email text,
  role text default 'user',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.profiles enable row level security;

-- Policy: Admin can do everything
create policy "Admins can do everything on profiles"
  on public.profiles
  using ( auth.jwt() -> 'user_metadata' ->> 'role' = 'admin' )
  with check ( auth.jwt() -> 'user_metadata' ->> 'role' = 'admin' );

-- Policy: Users can read their own data
create policy "Users can see their own profile"
  on public.profiles for select
  using ( auth.uid() = id );

-- Trigger to handle new user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'role', 'user'));
  return new;
end;
$$ language plpgsql security definer;

-- Trigger execution
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
