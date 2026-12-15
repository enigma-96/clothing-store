-- Update existing ban schemas to support temporary bans and strike tracking

-- Update banned_clients table
alter table banned_clients 
  add column if not exists ban_expires_at timestamp with time zone,
  add column if not exists strike_count integer default 1,
  add column if not exists suspicion_score integer default 0,
  add column if not exists is_permanent boolean default false;

-- Update banned_devices table
alter table banned_devices 
  add column if not exists ban_expires_at timestamp with time zone,
  add column if not exists strike_count integer default 1,
  add column if not exists suspicion_score integer default 0,
  add column if not exists is_permanent boolean default false;

-- Create function to auto-cleanup expired temporary bans
create or replace function cleanup_expired_bans()
returns void as $$
begin
  -- Clean up expired IP bans (only temporary ones)
  delete from banned_clients 
  where is_permanent = false 
    and ban_expires_at is not null 
    and ban_expires_at < now();
  
  -- Clean up expired device bans (only temporary ones)
  delete from banned_devices 
  where is_permanent = false
    and ban_expires_at is not null 
    and ban_expires_at < now();
end;
$$ language plpgsql;

-- Create a scheduled job to run cleanup every hour (optional - requires pg_cron extension)
-- If you have pg_cron enabled in Supabase, uncomment this:
-- select cron.schedule(
--   'cleanup-expired-bans',
--   '0 * * * *', -- Every hour
--   $$select cleanup_expired_bans();$$
-- );

-- Create indexes for faster expiration checks
create index if not exists idx_banned_clients_expires 
  on banned_clients(ban_expires_at) 
  where ban_expires_at is not null;

create index if not exists idx_banned_devices_expires 
  on banned_devices(ban_expires_at) 
  where ban_expires_at is not null;
