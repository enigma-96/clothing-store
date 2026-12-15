-- Drop the old constraint
alter table security_logs drop constraint if exists security_logs_severity_check;

-- Add new constraint with expanded levels
alter table security_logs add constraint security_logs_severity_check 
check (severity in ('info', 'warning', 'error', 'critical'));
