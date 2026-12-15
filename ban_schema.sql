-- Create a table to store banned IPs
create table if not exists banned_clients (
  ip_address text primary key,
  reason text,
  banned_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table banned_clients enable row level security;

-- Policy: Public can insert (The trap needs to ban the user)
create policy "Public can report bans"
  on banned_clients for insert
  with check ( true );

-- Policy: Public can read (The client needs to check if it's banned)
create policy "Public can check bans"
  on banned_clients for select
  using ( true );

-- Policy: Only Admins can delete (Unban)
create policy "Admins can unban"
  on banned_clients for delete
  using ( (auth.jwt() -> 'user_metadata')::jsonb ->> 'role' = 'admin' );
