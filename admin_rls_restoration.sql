-- MASTER RLS RESTORATION SCRIPT
-- RUN THIS IN SUPABASE SQL EDITOR TO FIX DATA VISIBILITY ISSUES

-- 1. SECURITY LOGS
ALTER TABLE security_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view security logs" ON security_logs;
CREATE POLICY "Admins can view security logs"
  ON security_logs FOR SELECT
  USING ( auth.jwt() -> 'user_metadata' ->> 'role' = 'admin' );

-- 2. BEHAVIORAL TRACKING
ALTER TABLE behavioral_tracking ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view tracking" ON behavioral_tracking;
CREATE POLICY "Admins can view all tracking"
  ON behavioral_tracking FOR SELECT
  USING ( auth.jwt() -> 'user_metadata' ->> 'role' = 'admin' );

DROP POLICY IF EXISTS "Public can track behaviors" ON behavioral_tracking;
CREATE POLICY "Allow public inserts for tracking"
  ON behavioral_tracking FOR INSERT
  WITH CHECK ( true );

DROP POLICY IF EXISTS "Public can update behaviors" ON behavioral_tracking;
CREATE POLICY "Allow public updates for tracking"
  ON behavioral_tracking FOR UPDATE
  USING ( true );

-- 3. PRODUCTS
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can insert/update/delete products" ON products;
CREATE POLICY "Admins have full access to products"
  ON products FOR ALL
  USING ( auth.jwt() -> 'user_metadata' ->> 'role' = 'admin' );

-- 4. BANNED CLIENTS & DEVICES
ALTER TABLE banned_clients ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage banned clients" ON banned_clients;
CREATE POLICY "Admins can manage banned clients"
  ON banned_clients FOR ALL
  USING ( auth.jwt() -> 'user_metadata' ->> 'role' = 'admin' );

ALTER TABLE banned_devices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage banned devices" ON banned_devices;
CREATE POLICY "Admins can manage banned devices"
  ON banned_devices FOR ALL
  USING ( auth.jwt() -> 'user_metadata' ->> 'role' = 'admin' );

-- 5. ORDERS (Ensuring table exists and is accessible)
CREATE TABLE IF NOT EXISTS orders (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    user_id uuid REFERENCES auth.users,
    total NUMERIC DEFAULT 0,
    status TEXT DEFAULT 'pending',
    items JSONB DEFAULT '[]'::jsonb
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view all orders" ON orders;
CREATE POLICY "Admins can view all orders"
  ON orders FOR SELECT
  USING ( auth.jwt() -> 'user_metadata' ->> 'role' = 'admin' );

-- 6. PROFILES (Ensuring consistency)
DROP POLICY IF EXISTS "Admins can do everything on profiles" ON public.profiles;
CREATE POLICY "Admins can do everything on profiles"
  ON public.profiles FOR ALL
  USING ( auth.jwt() -> 'user_metadata' ->> 'role' = 'admin' );

GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
