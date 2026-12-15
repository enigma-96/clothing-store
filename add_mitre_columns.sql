-- Migration: Add MITRE ATT&CK columns to security_logs
-- Run this in your Supabase SQL Editor

ALTER TABLE security_logs 
ADD COLUMN IF NOT EXISTS mitre_tactic TEXT,
ADD COLUMN IF NOT EXISTS mitre_technique TEXT;

COMMENT ON COLUMN security_logs.mitre_tactic IS 'MITRE ATT&CK Tactic name (e.g., Reconnaissance)';
COMMENT ON COLUMN security_logs.mitre_technique IS 'MITRE ATT&CK Technique name (e.g., Active Scanning)';
