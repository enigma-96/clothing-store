# Database Setup Instructions

## Important: Run These SQL Scripts in Your Supabase Dashboard

Before testing the new behavioral analysis system, you need to run the following SQL scripts in your Supabase dashboard:

### Step 1: Update Existing Ban Tables

Run this first to add temporary ban support:

**File:** `update_ban_schemas.sql`

1. Go to your Supabase dashboard
2. Navigate to the **SQL Editor**
3. Open the file `update_ban_schemas.sql` from your project folder
4. Copy and paste the contents
5. Click **Run**

### Step 2: Create Behavioral Tracking Table

**File:** `behavioral_tracking_schema.sql`

1. In the SQL Editor, create a new query
2. Copy and paste the contents of `behavioral_tracking_schema.sql`
3. Click **Run**

### Step 3: Create Captcha Challenges Table

**File:** `captcha_challenges_schema.sql`

1. In the SQL Editor, create a new query
2. Copy and paste the contents of `captcha_challenges_schema.sql`
3. Click **Run**

---

## Verification Checklist

After running the SQL scripts, verify the tables were created:

1. Go to **Table Editor** in Supabase
2. You should see these new tables:
   - ✅ `behavioral_tracking`
   - ✅ `captcha_challenges`
3. The existing tables should have new columns:
   - ✅ `banned_clients` → `ban_expires_at`, `strike_count`, `suspicion_score`, `is_permanent`
   - ✅ `banned_devices` → `ban_expires_at`, `strike_count`, `suspicion_score`, `is_permanent`

---

## Testing the System

Once database is set up, test these scenarios:

### Test 1: First Honeypot Access (Warning Only)
1. Open browser in incognito mode
2. Navigate to `http://localhost:5173/sys/ops/console`
3. ✅ **Expected**: Toast warning appears but no ban
4. ✅ **Expected**: Can still navigate to home page

### Test 2: Second Honeypot Access (Captcha Challenge)
1. Same incognito session
2. Navigate to `/sys/ops/console` again
3. ✅ **Expected**: Automatic redirect to `/verify-human`
4. ✅ **Expected**: Captcha challenge page appears
5. Solve the math problem correctly
6. ✅ **Expected**: Redirect to home page with success message

### Test 3: Third Access → Temporary Ban
1. Same incognito session
2. Navigate to `/sys/ops/console` a third time
3. ✅ **Expected**: Redirect to `/system-error` 
4. ✅ **Expected**: Shows "Access Temporarily Restricted" message
5. ✅ **Expected**: Countdown timer shows 24 hours

---

## Quick Start Commands

```bash
# The dev server should auto-reload with the new changes
# If not, restart it:
# Stop the current server (Ctrl+C), then:
npm run dev
```

Then open: http://localhost:5173
