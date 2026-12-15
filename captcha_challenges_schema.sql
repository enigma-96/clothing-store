-- Captcha Challenges Schema
-- Tracks captcha challenge attempts to prevent automated abuse

create table if not exists captcha_challenges (
  id uuid default gen_random_uuid() primary key,
  device_hash text,
  ip_address text,
  challenge_type text, -- 'math', 'pattern', 'word'
  challenge_shown_at timestamp with time zone default now(),
  challenge_passed boolean default false,
  failure_count integer default 0,
  passed_at timestamp with time zone
);

-- Enable RLS
alter table captcha_challenges enable row level security;

-- Policy: Public can insert (System needs to create challenges)
create policy "Public can create challenges"
  on captcha_challenges for insert
  with check ( true );

-- Policy: Public can update (To mark as passed/failed)
create policy "Public can update challenges"
  on captcha_challenges for update
  using ( true );

-- Policy: Public can read (To check challenge status)
create policy "Public can view challenges"
  on captcha_challenges for select
  using ( true );

-- Policy: Admins can delete (For cleanup)
create policy "Admins can delete challenges"
  on captcha_challenges for delete
  using ( (auth.jwt() -> 'user_metadata')::jsonb ->> 'role' = 'admin' );

-- Create indexes for faster lookups
create index if not exists idx_captcha_challenges_device_hash 
  on captcha_challenges(device_hash);

create index if not exists idx_captcha_challenges_ip 
  on captcha_challenges(ip_address);

-- Function to auto-cleanup old challenges (older than 1 hour)
create or replace function cleanup_old_captcha_challenges()
returns void as $$
begin
  delete from captcha_challenges 
  where challenge_shown_at < now() - interval '1 hour';
end;
$$ language plpgsql;
