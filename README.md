# 🛡️ Intelligent Behavioral Honeypot System

> Smart threat detection with progressive scoring and captcha verification

An e-commerce clothing store with an integrated intelligent honeypot security system that uses behavioral analysis to detect and prevent malicious activities while avoiding false positives.

---

## 🎯 Features

### E-Commerce Platform
- 🛍️ Full-featured online clothing store
- 🛒 Shopping cart and wishlist functionality
- 💳 Checkout and order management
- 👤 User authentication and profiles
- 📦 Order history tracking
- 🔐 Secure admin dashboard

### Security & Honeypot System
- 🕵️ **Behavioral Analysis** - Tracks suspicious patterns and calculates risk scores
- ⚠️ **Three-Strike System** - Progressive warnings before banning
- 🤖 **Captcha Verification** - Human verification with math/pattern/word challenges
- ⏰ **Temporary Bans** - 24-hour auto-expiring bans (not permanent)
- 📊 **Suspicion Scoring** - 0-100 risk assessment based on multiple signals
- 🔍 **Pattern Detection** - SQL injection, XSS, rate limiting, suspicious user-agents
- 📱 **Device Fingerprinting** - Canvas-based browser identification
- 💾 **Real-Time Logging** - All security events tracked in Supabase

---

## 🏗️ Tech Stack

**Frontend:**
- ⚛️ React 19 with Vite
- 🎨 Vanilla CSS (modern, responsive design)
- 🎭 Framer Motion (animations)
- 🧭 React Router (navigation)
- 🎯 Lucide React (icons)

**Backend & Database:**
- 🗄️ Supabase (PostgreSQL + Authentication + Real-time)
- 🔐 Row Level Security (RLS)

**Security:**
- 🛡️ Behavioral scoring algorithms
- 🧩 Canvas fingerprinting
- 🔒 Security headers (CSP, XSS protection)
- 📝 Input sanitization

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Supabase account

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd clothing-store

# Install dependencies
npm install

# Create .env file
cp .env.example .env
```

### Environment Variables

Create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Database Setup

⚠️ **Important:** Run these SQL scripts in your Supabase SQL Editor:

1. `update_ban_schemas.sql` - Add temporary ban support
2. `behavioral_tracking_schema.sql` - Create behavioral tracking table
3. `captcha_challenges_schema.sql` - Create captcha challenges table

See [DATABASE_SETUP.md](./DATABASE_SETUP.md) for detailed instructions.

### Run Development Server

```bash
npm run dev
```

Access the app at:
- **Local:** `http://localhost:5173/`
- **Network:** `http://[your-ip]:5173/` (accessible from other devices)

---

## 🔐 How the Security System Works

```
User Accesses Honeypot URL
         ↓
   Behavioral Analysis
         ↓
┌─────────────────────────┐
│ Strike 1: Warning Toast │  Score: 20/100
├─────────────────────────┤
│ Strike 2: Captcha       │  Score: 50/100
├─────────────────────────┤
│ Strike 3: Temp Ban      │  Score: 75/100
└─────────────────────────┘
         ↓
   24-Hour Ban
         ↓
   Auto-Unban
```

### Behavioral Scoring

| Behavior | Score Added |
|----------|-------------|
| First honeypot access | +20 |
| Second honeypot access | +30 |
| Third honeypot access | +50 |
| SQL injection attempt | +40 |
| XSS attempt | +30 |
| Rapid requests (>15/10s) | +25 |
| Suspicious user-agent | +15 |
| Failed captcha | +20 |

**Action Thresholds:**
- **Score ≥ 20:** Warning toast notification
- **Score ≥ 50:** Redirect to captcha challenge
- **Score ≥ 75:** Apply 24-hour temporary ban

### Honeypot Trap URLs

The following URLs trigger behavioral tracking:
- `/sys/ops/console` - Fake admin console (looks legitimate)
- `/admin` - Standard admin path trap
- `/wp-admin` - WordPress admin trap
- `/admin-keys` - Robots.txt bait
- `/sensitive-data.txt` - File bait
- `/backup/db.sql` - Database bait

**Real Admin Portal:** Uses obfuscated routes defined in `constants/routes.js`

---

## 🧪 Testing the System

### Test 1: First Honeypot Access (Warning)
1. Open incognito browser
2. Navigate to `http://localhost:5173/sys/ops/console`
3. ✅ See warning toast: "⚠️ Strike 1/3"
4. ✅ Can still browse normally

### Test 2: Second Access (Captcha)
1. Visit `/sys/ops/console` again
2. ✅ Auto-redirect to `/verify-human`
3. ✅ Solve math captcha
4. ✅ Redirect to home on success

### Test 3: Third Access (Temporary Ban)
1. Visit `/sys/ops/console` third time
2. ✅ Shows "Access Temporarily Restricted"
3. ✅ Countdown timer displays remaining time

---

## 📁 Project Structure

```
clothing-store/
├── src/
│   ├── components/       # Reusable UI components
│   ├── context/          # React Context providers
│   │   ├── SecurityContext.jsx  # Behavioral analysis logic
│   │   └── ToastContext.jsx     # Notifications
│   ├── pages/
│   │   ├── trap/         # Honeypot pages
│   │   │   ├── SysAdmin.jsx      # Fake admin console
│   │   │   └── SystemError.jsx   # Ban page
│   │   ├── admin/        # Real admin dashboard
│   │   └── CaptchaChallenge.jsx  # Human verification
│   ├── utils/
│   │   ├── behaviorScoring.js    # Scoring algorithms
│   │   ├── captchaGenerator.js   # Challenge generator
│   │   └── fingerprint.js        # Device fingerprinting
│   └── App.jsx           # Main app with routing
├── *.sql                 # Database schemas
└── DATABASE_SETUP.md     # Setup instructions
```

---

## 🔧 Configuration

### Adjust Suspicion Thresholds

Edit `src/utils/behaviorScoring.js`:

```javascript
export const SUSPICION_THRESHOLDS = {
  WARNING: 20,   // Show warning toast
  CAPTCHA: 50,   // Require captcha
  BAN: 75,       // Apply temporary ban
};
```

### Change Ban Duration

Edit `src/context/SecurityContext.jsx` (line ~275):

```javascript
await applyTemporaryBan(24); // Change 24 to desired hours
```

---

## 📊 Admin Dashboard

Access the secure admin panel:
1. Navigate to `/admin/setup/migration` (first time only)
2. Create admin account at `/admin/setup/signup`
3. Login at `/admin/access/login`

**Dashboard Features:**
- 📈 Security event monitoring
- 🚫 Manual ban/unban users
- 📦 Product management
- 📋 Order management
- 👥 User management

---

## 🛠️ Build for Production

```bash
# Build optimized bundle
npm run build

# Preview production build
npm run preview
```

Deploy to Vercel, Netlify, or any static hosting platform.

---

## 🔒 Security Features

- ✅ Input sanitization (XSS prevention)
- ✅ Security headers (CSP, X-Frame-Options, etc.)
- ✅ Row Level Security (RLS) in Supabase
- ✅ Device fingerprinting
- ✅ Rate limiting
- ✅ Behavioral analysis
- ✅ Captcha verification

---

## 📝 License

MIT License - feel free to use for learning or commercial projects.

---

## 🤝 Contributing

This is a learning project. Feel free to:
- Report bugs
- Suggest features
- Submit pull requests
- Use as a template for your own projects

---

## ⚠️ Important Notes

### This is NOT AI/Machine Learning
Despite the name, this system uses **rule-based heuristics**, not AI:
- Pattern matching (regex)
- Fixed scoring weights
- Threshold logic
- Deterministic algorithms

### Future AI Enhancements (Potential)
- Anomaly detection ML models
- NLP for malicious intent detection
- Behavioral biometrics
- Graph neural networks for attack pattern correlation

---

## 📚 Documentation

- [DATABASE_SETUP.md](./DATABASE_SETUP.md) - Database installation guide
- [Implementation Walkthrough](https://github.com/...) - Full technical details

---

## 🙏 Acknowledgments

Built with:
- React + Vite
- Supabase
- Lucide Icons
- Framer Motion

---

**Made with ❤️ for learning web security concepts**
