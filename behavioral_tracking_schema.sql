-- Behavioral Tracking Schema
-- Tracks suspicious behaviors and calculates suspicion scores per session

create table if not exists behavioral_tracking (
  id uuid default gen_random_uuid() primary key,
  device_hash text,
  ip_address text,
  suspicion_score integer default 0,
  strike_count integer default 0,
  last_honeypot_access timestamp with time zone,
  honeypot_access_count integer default 0,
  rapid_request_count integer default 0,
  injection_attempt_count integer default 0,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  
  -- Composite unique key to track unique device+IP combinations
  unique(device_hash, ip_address)
);

-- Enable RLS
alter table behavioral_tracking enable row level security;

-- Policy: Public can insert/update (The system needs to track behavior)
create policy "Public can track behaviors"
  on behavioral_tracking for insert
  with check ( true );

create policy "Public can update behaviors"
  on behavioral_tracking for update
  using ( true );

-- Policy: Public can read (To check suspicion scores)
create policy "Public can view tracking"
  on behavioral_tracking for select
  using ( true );

-- Policy: Admins can delete (For cleanup)
create policy "Admins can delete tracking"
  on behavioral_tracking for delete
  using ( (auth.jwt() -> 'user_metadata')::jsonb ->> 'role' = 'admin' );

-- Create index for faster lookups
create index if not exists idx_behavioral_tracking_device_hash 
  on behavioral_tracking(device_hash);

create index if not exists idx_behavioral_tracking_ip 
  on behavioral_tracking(ip_address);

-- Function to auto-update the updated_at timestamp
create or replace function update_behavioral_tracking_timestamp()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Trigger to auto-update timestamp on changes
create trigger update_behavioral_tracking_modtime
  before update on behavioral_tracking
  for each row
  execute function update_behavioral_tracking_timestamp();
