# Clothing Store & Behavioral Honeypot — Master Manual

This manual describes the project as it exists in this repository: its storefront, client-side data flow, Supabase integration, honeypot/security pipeline, scoring and ML behavior, admin area, configuration points, setup, and known gaps. It is an implementation guide, not a claim that the current client-side controls provide production-grade security.

> **Security notice:** The repository contains client-side admin verification and bypass logic. A browser-delivered PIN check, token, hidden path, or keyboard bridge is not a trusted security boundary. This manual intentionally does **not** publish PINs, verifier hashes, salts, bypass values, or other credential-like material. Treat any values already present in client source as disclosed and rotate/remove them. There is currently no safe, repository-documented admin PIN to use.

## 1. What this project is

A React single-page clothing storefront paired with an experimental behavioral honeypot and monitoring dashboard. The storefront supports catalog browsing, authentication, cart, wishlist, checkout simulation, and order history. The security layer tracks selected suspicious actions, assigns a risk score, can request a client-side CAPTCHA, records selected activity in Supabase, and supplies monitoring data to admin pages.

There is no separate application server in this repository. The browser talks to Supabase directly through the Supabase JavaScript client, and the payment and CAPTCHA flows are simulations/client-side implementations. Database policy, trusted authorization, payment processing, and enforceable abuse controls must therefore be supplied by secured server-side services and Supabase RLS—not by React route hiding.

## 2. Technology and runtime layout

- **UI/runtime:** React 19, Vite, React Router, plain CSS, Framer Motion, Lucide icons.
- **Data/auth:** Supabase JS client, Supabase Auth, PostgreSQL and Realtime.
- **Behavior model:** TensorFlow.js autoencoder loaded from the public model assets; custom mouse-event feature extraction.
- **Visualization/export:** D3-based graph support and jsPDF libraries.
- **Entry point:** provider tree and root render in [src/main.jsx](src/main.jsx).
- **Routes:** mounted page tree in [src/App.jsx](src/App.jsx).
- **Scripts:** `npm run dev`, `npm run build`, `npm run lint`, and `npm run preview` are defined in [package.json](package.json). No test script is defined there.

The app's providers hold shared state. `ToastProvider`, `ThemeProvider`, `SecurityProvider`, `CouponProvider`, `AuthProvider`, `CartProvider`, `WishlistProvider`, `OrderProvider`, and `ProductProvider` are mounted in [src/main.jsx](src/main.jsx). Keep provider ordering in mind when introducing a context dependency: a consumer must be rendered beneath its provider.

## 3. Repository map: where to look

| Area | Responsibility |
|---|---|
| [src/pages/Home.jsx](src/pages/Home.jsx), [src/pages/Checkout.jsx](src/pages/Checkout.jsx) | Storefront, account, checkout, and CAPTCHA screens. |
| [src/pages/admin/Security.jsx](src/pages/admin/Security.jsx) | Admin dashboard, products, orders, users, security monitoring. |
| [src/pages/trap/SysAdmin.jsx](src/pages/trap/SysAdmin.jsx), [src/pages/trap/SystemError.jsx](src/pages/trap/SystemError.jsx) | Decoy admin console and system-error/ban screen. |
| [src/components/AdminGateway.jsx](src/components/AdminGateway.jsx), [src/components/ProductCard.jsx](src/components/ProductCard.jsx) | Shared UI, gateway, route guard, error boundary, and visualization components. |
| [src/context/AuthContext.jsx](src/context/AuthContext.jsx), [src/context/SecurityContext.jsx](src/context/SecurityContext.jsx) | Shared session, product, cart, order, wishlist, coupon, theme, toast and security state. |
| [src/utils/behaviorScoring.js](src/utils/behaviorScoring.js), [src/utils/validation.js](src/utils/validation.js) | Scoring, validation/sanitization, CAPTCHA generation, fingerprint and MITRE labels, metrics. |
| [src/ml/behaviorTracker.js](src/ml/behaviorTracker.js), [src/ml/anomalyModel.js](src/ml/anomalyModel.js) | Mouse-event feature extraction and anomaly model inference. |
| [public/models/model.json](public/models/model.json), [public/models/normalization_stats.json](public/models/normalization_stats.json) | TensorFlow model definition/weights metadata and feature normalization/threshold values. |
| [src/lib/supabase.js](src/lib/supabase.js), [src/lib/paymentGateway.js](src/lib/paymentGateway.js) | Supabase client setup and mock payment gateway. |
| [database/master_schema.sql](database/master_schema.sql) and root SQL scripts | Database schemas, migrations, policy changes, backfills, and maintenance scripts. These are currently fragmented; see §11. |
| [src/data/products.js](src/data/products.js) | Bundled product seed data. The current product context does not automatically fall back to it when the database is empty or errors. |
| [vercel.json](vercel.json) and [vite.config.js](vite.config.js) | Hosting response headers and Vite development/build configuration. |

Root-level `.mjs` and `.js` maintenance utilities handle product cleanup, image/hash verification, product updates, and inventory maintenance. They are data-maintenance tools, not part of the browser request flow.

## 4. End-to-end user journey

### 4.1 App boot

1. Vite loads [index.html](index.html), then [src/main.jsx](src/main.jsx) mounts the React application.
2. The router is created and shared providers are mounted.
3. `AuthProvider` restores the Supabase session and subscribes to auth changes in [src/context/AuthContext.jsx](src/context/AuthContext.jsx).
4. Product, coupon, wishlist/order, and security providers load their respective browser or Supabase state. The security provider also initializes the model/tracker and checks local/database ban state.

### 4.2 Browsing and catalog

- [src/context/ProductContext.jsx](src/context/ProductContext.jsx) fetches rows from Supabase `products`, ordered by `id`. When there are no rows or a query fails, products remain empty; the bundled `INITIAL_PRODUCTS` is imported but not used as an automatic fallback.
- Home, category, product detail, and not-found pages render the corresponding views. Suspicious paths/inputs may call `trackBehavior()` from the security context.
- A guest cart is in in-memory state; the cart context persists it to local storage only for a signed-in user and clears it after sign-out. See [src/context/CartContext.jsx](src/context/CartContext.jsx).
- Wishlist behavior differs: guests use local storage, signed-in users read/write Supabase `wishlists`; see [src/context/WishlistContext.jsx](src/context/WishlistContext.jsx).

### 4.3 Sign-up, sign-in and profile identity

- `AuthContext` validates name/email/password before signup, normalizes email, sanitizes the display name, and calls Supabase Auth. Login validates the email and signs in with password. Errors are generally made user-friendly and login failures are not specific enough to disclose account existence.
- Password/name/email rules live in [src/utils/validation.js](src/utils/validation.js); escaping/sanitizing helpers live in [src/utils/sanitize.js](src/utils/sanitize.js).
- Current `isAdmin` is derived from `user.user_metadata.role === 'admin'` and excludes anonymous users. This is UI state only; authorization must also be enforced in database policies or trusted backend code.

### 4.4 Coupons and checkout

- [src/context/CouponContext.jsx](src/context/CouponContext.jsx) reads `coupons`, validates code status/date/usage limit in the client, and records repeated invalid-code attempts through `trackBehavior()`. If the table is missing, it uses an in-memory demo coupon.
- [src/lib/paymentGateway.js](src/lib/paymentGateway.js) is a mock payment implementation. It simulates a delay, runs a card-number format check, rejects selected demo inputs, and creates a random token. `verifyToken()` only performs local token-prefix/amount checks. It is not a real processor or server-side verification.
- [src/context/OrderContext.jsx](src/context/OrderContext.jsx) requires a signed-in user, checks the current behavior record, verifies a payment token, reloads catalog prices, rejects unknown product IDs and invalid quantities, recalculates the total, then inserts an order and order items. If order-item insertion fails, it attempts to delete the just-created order.
- These checks are useful demo logic but are client-controlled and must be moved to a trusted server/edge function with a real payment provider before handling real payments. Do not store actual card credentials in this application.

## 5. Route map and page behavior

Mounted routes are declared in [src/App.jsx](src/App.jsx):

### Storefront routes

- `/`, `/category/:id`, `/product/:id`
- `/login`, `/signup`, `/profile`, `/orders`
- `/cart`, `/checkout`, `/wishlist`
- `/verify-human` for the CAPTCHA screen

Most storefront routes are nested under `MainLayout`. Unknown paths under that layout render `NotFound`.

### Honeypot and error routes

- `/sysadmin` renders the decoy console.
- Common admin-looking paths and bait file paths are mapped to `SystemError` (for example `/admin`, `/wp-admin`, `/admin-keys`, `/backup/db.sql`, and `/config/secrets.json`). The complete, authoritative current list is the explicit route declarations in [src/App.jsx](src/App.jsx), not the older README examples.
- `/system-error` and `/admin-old` also render the system-error page.
- Trap screens report selected events through the security context. They are decoys; they are not legitimate admin sign-in pages.

### Admin route family

The currently mounted admin route family has the shape `/gateway/:token/`, with child pages `/gateway/:token/products`, `/gateway/:token/orders`, `/gateway/:token/users`, and `/gateway/:token/security`. These are route templates, not a guarantee of authorization. `AdminGateway` controls the route outlet; the implementation is client-side and should not be treated as secure authentication.

[README.md](README.md) and [DATABASE_SETUP.md](DATABASE_SETUP.md) mention older setup/login paths that are not mounted by the current router. Admin migration/login/signup components are imported but not routed in the current route tree. `AdminRoute` is not used as the current route wrapper. Verify [src/App.jsx](src/App.jsx) before relying on any setup instructions in older documentation.

## 6. Security/honeypot pipeline, step by step

1. **Startup and local state:** `SecurityProvider` initializes security state, starts model/tracker setup, and checks for a locally stored ban marker. Local storage can be edited by a visitor, so it is only a UI convenience.
2. **IP/device lookup:** the app requests the public IP from an external IP lookup endpoint and computes a device fingerprint from browser attributes and a canvas result. The fingerprint is SHA-256 hashed in [src/utils/fingerprint.js](src/utils/fingerprint.js). This is a pseudonymous identifier, not proof of identity; it can be unavailable or unstable and has privacy implications.
3. **Database lookup:** the provider checks behavioral records and ban tables (`behavioral_tracking`, `banned_devices`, `banned_clients`). It may restore strike/shadow state and remove expired entries.
4. **Event sources:** trap pages, not-found handling, URL-pattern checks, coupon attempts, checkout/order integrity checks, and ML anomaly detection can call `trackBehavior()` or `logEvent()`. Search for these calls when adding/changing an event source.
5. **Score update and event labels:** `trackBehavior()` loads the behavior row, increments counters/score according to event type, upserts it, logs an event, then chooses a response from the current score thresholds. The logger adds static MITRE tactic/technique labels via [src/utils/mitreMapping.js](src/utils/mitreMapping.js); these labels are reporting metadata and do not determine the score.
6. **Response:** below threshold, activity is recorded; warning-level action is silently tracked in this path; the CAPTCHA threshold navigates to `/verify-human`; the ban threshold calls progressive ban handling. Later strike states can apply shadow behavior rather than an obvious ban.
7. **CAPTCHA:** the page creates and checks its challenge in the browser, then records pass/fail through the security context. This is not a server-verified CAPTCHA.
8. **Monitoring:** the admin Security page fetches event/behavior/ban data, listens for Supabase Realtime changes, computes display metrics, and supports dashboard actions such as export/reset/ban, subject to database policy.

The main implementation is [src/context/SecurityContext.jsx](src/context/SecurityContext.jsx); event definitions/weights and helper thresholds are in [src/utils/behaviorScoring.js](src/utils/behaviorScoring.js).

## 7. Scoring methods and exact active behavior

### 7.1 Configured weights and action thresholds

Weights declared in [src/utils/behaviorScoring.js](src/utils/behaviorScoring.js):

| Event/condition | Configured increment |
|---|---:|
| Honeypot access: first / second / third+ | +10 / +30 / +60 |
| Honeypot action / critical honeypot action | +25 / +100 |
| SQL injection / XSS | +45 / +40 |
| Rapid requests / suspicious agent | +20 / +15 |
| Failed CAPTCHA / form spam / scanning | +15 / +15 / +15 |

Configured score thresholds are warning **40**, CAPTCHA **70**, ban **95**, permanent **130**. `getActionFromScore()` maps ban, CAPTCHA, warning, then allow. The `PERMANENT` threshold is not returned as a distinct action by that helper.

### 7.2 What the active `trackBehavior()` path actually changes

- `honeypot_access`: increments access and strike counters; score uses first/second/third+ values above.
- `honeypot_action`, `honeypot_critical`, `rapid_requests`, `injection_attempt`, `xss_attempt`, `scanning_attempt`: use corresponding configured weight; injection/XSS increment the shared injection counter.
- `ml_anomaly`: adds `round(10 × metadata.prob)` when metadata has a truthy score; probability is clamped/derived in the model-monitor effect.
- Unrecognized event types add **10** by default.
- New score is added to the previous stored score; this path does not cap it at 100.
- Score decisions are evaluated after save. Warning action is not surfaced to the user here despite the helper message existing.

**Important difference:** `calculateSuspicionScore()` independently calculates a score from stored counters and caps at 100, but the provider's active `trackBehavior()` code updates the score incrementally and does not call this helper. Similarly, `checkRateLimit()` is a utility with a 15 events / 10 second session-storage window, but no general application caller was found. Do not assume either helper drives live enforcement unless it is explicitly wired in.

### 7.3 Decay, strikes and progressive response

- A periodic effect subtracts **5** score points every **45 seconds**, down to a floor of `strike_count × 20`.
- Configured ban durations are 15 minutes for strike 1, 2 hours for strike 2, 24 hours for strike 3, then 30 days for later strikes.
- The routine labels strikes 1–2 as visible bans and later levels as shadow states; separate circuit-breaker logic can set shadow level when strike or rapid-request counters are high.
- Review before changing: `honeypot_access` increments `strike_count` before passing the updated row into ban logic, while ban logic also calculates the next strike from its input. This can advance strike state more than intended. Test and reconcile this before relying on the progression.
- There are also edge cases in local ban expiry and permanent-ban checks. Validate behavior in a disposable test project before deploying any ban-policy change.

### 7.4 Pattern heuristics

`detectSQLInjection()` and `detectXSS()` in [src/utils/behaviorScoring.js](src/utils/behaviorScoring.js) use regular expressions and are heuristic indicators. The URL monitor decodes the path/query then checks these patterns. They can produce false positives and false negatives; they are telemetry signals, not safe substitutes for parameterized database operations, server-side validation, context-aware output encoding, or a WAF.

The helper `isSuspiciousUserAgent()` matches broad automation-related strings, but the active flow does not currently call it. `checkRateLimit()` is also not wired to general navigation/network traffic. A dedicated server-side rate limiter should own real request throttling.

## 8. CAPTCHA, browser behavior ML and identifiers

### CAPTCHA

[src/pages/CaptchaChallenge.jsx](src/pages/CaptchaChallenge.jsx) currently uses a math challenge, has a three-attempt UI limit, and calls `verifyCaptcha()`. The shared generator [src/utils/captchaGenerator.js](src/utils/captchaGenerator.js) also supports pattern and word challenges, but those are not selected by the current page. Challenge and answer exist in client memory, so a visitor can inspect/modify the client; it is a demo friction step, not bot-proof verification. A failed challenge currently routes through the injection scoring case; passing reduces the stored score by 20. The challenge record goes to `captcha_challenges`.

### Behavioral ML

- [src/ml/behaviorTracker.js](src/ml/behaviorTracker.js) registers mouse, click, scroll, and key listeners but currently retains only mouse-move coordinates/timestamps (up to 5,000 points).
- It derives 20 inputs: speed/acceleration statistics, straightness/path lengths, average direction change, pause count/duration, event rate, bounding box, duration, count, and starting coordinates.
- [src/ml/anomalyModel.js](src/ml/anomalyModel.js) loads `/models/model.json` and normalization data. It standardizes features with stored means and standard deviations and computes mean squared reconstruction error from the autoencoder. Error above the stored threshold is an anomaly.
- The model-monitor effect checks every 3 seconds, after recent movement and more than 10 points. The checked-in threshold is approximately **2.5539**. It derives `prob = min(error / (2 × threshold), 1)` and requires anomaly plus `prob > 0.85`; this effectively requires error above about `1.7 × threshold` (approximately **4.34** with the current threshold). This value is a scaled error, not a statistically calibrated probability.
- The threshold and feature normalization can be changed/retrained via [public/models/normalization_stats.json](public/models/normalization_stats.json) and the model definition in [public/models/model.json](public/models/model.json). Feature order/meaning must remain consistent between `extractFeatures()` and training/model metadata. The movement counter stops increasing after its capped buffer stabilizes, which can stop later inference checks.

### Fingerprinting and privacy

The browser fingerprint includes user agent, language, color depth, screen dimensions, timezone offset, and a canvas rendering, then hashes the combined input. Security event logging also includes browser/platform/screen/path and the retrieved IP in details. Review consent, retention, access, minimization, and IP handling before production use. Despite the column name `ip_hash` in one write path, the code stores the fetched IP value there; do not assume it is hashed.

## 9. Admin dashboard and access safety

### Current route structure (not credentials)

The mounted admin UI lives under the `/gateway/:token/` route family and its four child route paths listed in §5. There are **no safe PINs documented here**. Source code contains a fixed client-side PIN verifier and other client-side gateway material; these are inspectable in a browser bundle and must be considered compromised. Additionally, client-only bridge/secret-path logic can bypass normal role checks in the admin layout. Do not treat either a PIN prompt or an obscure route as legitimate authorization. The current route component wraps child pages with [src/layouts/AdminLayout.jsx](src/layouts/AdminLayout.jsx) after its client-side challenge.

The repository's intended identity indicator is Supabase user metadata with role `admin`, but the client check in [src/context/AuthContext.jsx](src/context/AuthContext.jsx) is not sufficient. Admin authorization must be enforced by RLS and/or a trusted server-side function for every privileged query/mutation. The current admin route tree uses `AdminGateway`; the separate `AdminRoute` component is not wired into it. Admin setup URLs in older docs are stale, and the account creation components are not currently mounted.

**Recommended remediation before deployment:**

1. Remove client-embedded PIN/token verifiers and all client-only authorization bypasses.
2. Use Supabase Auth identities with admin role claims set only through trusted administrative tooling; never from an untrusted browser form.
3. Add restrictive RLS policies and verify every admin table mutation fails for a normal user, even if they call Supabase directly.
4. If a PIN or second factor is required, verify it in a trusted server/edge function with rate limiting, lockout/audit, and secret storage outside the frontend bundle. Do not use a static frontend hash as the control.
5. Regenerate any real credentials that were ever committed or deployed; do not copy source values into documentation or chat.

Dashboard pages: [src/pages/admin/Dashboard.jsx](src/pages/admin/Dashboard.jsx), [src/pages/admin/Products.jsx](src/pages/admin/Products.jsx), [src/pages/admin/Orders.jsx](src/pages/admin/Orders.jsx), [src/pages/admin/Users.jsx](src/pages/admin/Users.jsx), and [src/pages/admin/Security.jsx](src/pages/admin/Security.jsx). Security metrics helpers live in [src/utils/securityMetrics.js](src/utils/securityMetrics.js). The metrics include MTTB (first observed event to first ban event by IP key), a capped unique-IP/profile ratio, and the most frequent honeypot path. The dashboard operates on a limited latest-log window for some metrics, so treat its aggregates as operational estimates rather than complete-history analytics.

## 10. Supabase setup, database and deployment

### Client environment

[src/lib/supabase.js](src/lib/supabase.js) reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. These `VITE_` variables are included in browser code. Use only a Supabase publishable/anon key with restrictive RLS; never put a service-role key in the frontend. The project does not currently include an `.env.example`, although older README instructions refer to one. Supply environment values through your local ignored environment file or deployment environment settings.

The custom auth storage wrapper in this file Base64-encodes JSON. Base64 is reversible encoding, not encryption, and must not be described as encrypted secret storage.

### Database objects used by the app

The current browser code expects at least `products`, `profiles`, `wishlists`, `coupons`, `orders`, `order_items`, `security_logs`, `behavioral_tracking`, `captcha_challenges`, `banned_clients`, and `banned_devices` (exact needs vary by page/feature). SQL files define overlapping subsets and policies.

[DATABASE_SETUP.md](DATABASE_SETUP.md) directs users to a short list of scripts, but repository schemas/policies are not fully aligned. Examples observed in this source snapshot:

- Client security logs write `ip_hash`; the consolidated schema and other security schema scripts do not consistently use the same column names.
- Behavioral policy scripts differ in read/write permissions; one allows broad public updates while another tightens some reads but still allows public updates.
- Some app tables used in code (such as wishlist/coupon/profile) are not represented in the consolidated schema shown.
- Ban policy scripts vary between public inserts and admin-only management.

Therefore, do not assume that running [database/master_schema.sql](database/master_schema.sql) alone, or following an old ordered checklist, results in the exact live schema/policy state expected by the app. Before setup or migrations, inventory the actual Supabase project, make a backup, reconcile all expected columns/constraints/RLS, and validate with ordinary-user and admin test accounts. Avoid running multiple conflicting policy scripts blindly.

### Build/deployment

- Local development: install dependencies with npm, set the two Supabase client variables, then run `npm run dev`.
- Production bundle: `npm run build`; local static preview: `npm run preview`.
- Lint: `npm run lint`.
- Vercel headers/rewrites are in [vercel.json](vercel.json); Vite config is in [vite.config.js](vite.config.js). Confirm production headers (especially CSP) at the deployed host rather than relying on README claims.
- A static Vite deployment is not a server. Any true secret, privileged role decision, payment confirmation, CAPTCHA verification, or rate limit belongs in a trusted backend/edge function and database policies.

## 11. Where to change things

| Change requested | Primary file(s) | Notes |
|---|---|---|
| Add/change routes | [src/App.jsx](src/App.jsx) | Confirm route is mounted and nested under the desired layout. |
| Change global provider/state | [src/main.jsx](src/main.jsx), relevant context such as [src/context/AuthContext.jsx](src/context/AuthContext.jsx) | Respect provider dependency order. |
| Adjust score weights/threshold values | [src/utils/behaviorScoring.js](src/utils/behaviorScoring.js) | Also inspect active switch logic in [src/context/SecurityContext.jsx](src/context/SecurityContext.jsx); not all helpers are wired in. |
| Add a suspicious event source | Caller page/context plus [src/context/SecurityContext.jsx](src/context/SecurityContext.jsx) | Add/confirm score case, log type, metadata privacy, and tests. |
| Change decay, strikes, bans, shadow behavior | [src/context/SecurityContext.jsx](src/context/SecurityContext.jsx) | Test interactions across local state, database expiry, and concurrent sessions. |
| Change SQLi/XSS URL heuristics | [src/utils/behaviorScoring.js](src/utils/behaviorScoring.js) | Regex telemetry only; never rely on it as the primary security control. |
| Change CAPTCHA type/generation/validation | [src/pages/CaptchaChallenge.jsx](src/pages/CaptchaChallenge.jsx), [src/utils/captchaGenerator.js](src/utils/captchaGenerator.js), [src/context/SecurityContext.jsx](src/context/SecurityContext.jsx) | Move answer generation/verification server-side for real protection. |
| Change ML inputs | [src/ml/behaviorTracker.js](src/ml/behaviorTracker.js), [public/models/normalization_stats.json](public/models/normalization_stats.json), [public/models/model.json](public/models/model.json) | Retrain and keep feature order/scaling exactly aligned. |
| Adjust admin role/UI gates | [src/context/AuthContext.jsx](src/context/AuthContext.jsx), [src/components/AdminGateway.jsx](src/components/AdminGateway.jsx), [src/layouts/AdminLayout.jsx](src/layouts/AdminLayout.jsx), [src/components/AdminRoute.jsx](src/components/AdminRoute.jsx) | Current client design is unsafe; repair server/RLS authorization first. Do not add a new frontend secret. |
| Change Supabase URL/key/client behavior | [src/lib/supabase.js](src/lib/supabase.js) and deployment environment | Frontend key is public; enforce least privilege in RLS. |
| Change order/payment behavior | [src/context/OrderContext.jsx](src/context/OrderContext.jsx), [src/lib/paymentGateway.js](src/lib/paymentGateway.js) | Current gateway is simulation; replace with real server-side provider integration. |
| Change product seed list | [src/data/products.js](src/data/products.js) | Current runtime reads Supabase rather than silently using this fallback. |
| Change RLS/schema | SQL scripts at repository root and [database/master_schema.sql](database/master_schema.sql) | Reconcile conflicts first and validate deployed policies. |
| Change hosting/security headers | [vercel.json](vercel.json), [vite.config.js](vite.config.js) | Verify actual response headers on the deployment. |

## 12. Known gaps and correctness caveats

1. **Admin security is not production-ready:** client-side PIN/token material and bypass logic exist; the actual current route tree does not use the standalone admin role guard. Remove the bypass and enforce authorization in Supabase/server.
2. **Payment is simulated:** tokens are generated/verified in browser code; no real processor or trusted payment callback is present.
3. **CAPTCHA is client-side:** challenge answers and attempt count are inspectable/modifiable. The page's failed challenge is currently scored using the injection event path rather than the configured failed-CAPTCHA weight.
4. **Scoring docs drift:** README thresholds/weights and honeypot URLs differ from active source. Use the source files referenced in §7 and §5 as current behavior.
5. **Security score helpers are partly dormant:** configured user-agent and rate-limit helpers and the recompute/cap helper are not the same as the live incremental scoring path.
6. **Strike logic requires review:** access increments strikes, and ban handling can increment again. Permanent flags, expiry timestamps, local storage state, and shadow behavior should be tested as a complete state machine.
7. **Database setup is inconsistent:** schema names, expected columns, and RLS policies vary among scripts. A migration baseline and automated schema/policy verification are needed.
8. **Logging needs data minimization:** avoid storing secrets/payment tokens in metadata; an invalid payment path currently includes the submitted token in event metadata. Redact it before logging. Review IP/fingerprint collection and retention.
9. **Client-side defenses are bypassable:** local storage flags, route checks, regexes, score decisions and client checks can be manipulated. Keep them as UX/telemetry only; enforce security decisions on trusted infrastructure.
10. **Product fallback is not active:** imported seed data is not automatically used when Supabase products are empty/unavailable.
11. **Metrics are heuristic/windowed:** dashboard ratios and MTTB group by stored IP-like values and sometimes use only recent logs; they should not be read as complete forensic counts.
12. **No automated test command is configured:** add tests for the scoring state machine, routes, RLS authorization and order validation before relying on changes.

## 13. Practical change and verification workflow

1. Identify whether the change belongs to a page, context, utility, ML model, Supabase schema/policy, or deployment config using §3 and §11.
2. Trace both the caller and implementation. For a security event, verify event name, increment, persistence, threshold action, and admin display.
3. For DB work, compare app query columns with all SQL scripts and the actual Supabase schema before running changes.
4. Never place secrets or privileged authorization logic in a `VITE_` variable or browser component.
5. Run `npm run lint` and `npm run build` after code changes. Add targeted tests where possible; this repository currently has no configured test script.
6. Validate storefront flows with guest and signed-in accounts, and validate admin access with ordinary and admin test users against actual RLS—not only by navigating to a hidden route.
7. For security changes, exercise score thresholds, decay, CAPTCHA pass/fail, ban expiry, and session reset in a disposable project before production deployment.

## 14. Source-of-truth order

When this manual, the older [README.md](README.md), a SQL comment, and runtime code disagree, prefer in this order:

1. The currently mounted route and component behavior in [src/App.jsx](src/App.jsx) and relevant source files.
2. The actual deployed Supabase schema and RLS policy state (verify it directly; repository SQL files may conflict).
3. The SQL migration/script that has been reviewed and selected for the target database.
4. Older explanatory material such as [README.md](README.md) and [DATABASE_SETUP.md](DATABASE_SETUP.md), which contain stale routes and scoring expectations.

This manual was written from the repository snapshot and should be updated alongside any source/schema change that alters the documented behavior.
