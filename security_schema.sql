-- Create a table to track suspicious activity
create table if not exists security_logs (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  event_type text not null,
  ip_hash text, -- We will store a session ID or hash here
  details jsonb, -- Browser info, path, etc.
  severity text check (severity in ('low', 'medium', 'high', 'critical')),
  mitre_tactic text,
  mitre_technique text
);

-- Enable Security
alter table security_logs enable row level security;

-- Policy: Only Admins can VIEW logs
create policy "Admins can view security logs"
  on security_logs for select
  using ( (auth.jwt() -> 'user_metadata')::jsonb ->> 'role' = 'admin' );

-- Policy: Public can INSERT logs (The trap needs to be able to report the bot)
create policy "Public can report security events"
  on security_logs for insert
  with check ( true );
