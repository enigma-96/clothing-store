-- Create a table to store banned Device Hashes
create table if not exists banned_devices (
  device_hash text primary key,
  last_ip text,
  reason text,
  banned_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table banned_devices enable row level security;

-- Policy: Public can insert (The trap needs to ban the device)
create policy "Public can report device bans"
  on banned_devices for insert
  with check ( true );

-- Policy: Public can read (The client needs to check if its device is banned)
create policy "Public can check device bans"
  on banned_devices for select
  using ( true );

-- Policy: Only Admins can delete (Unban)
create policy "Admins can unban devices"
  on banned_devices for delete
  using ( auth.jwt() -> 'user_metadata' ->> 'role' = 'admin' );
