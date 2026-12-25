# API Endpoints, Database & Environment Setup Reference

## 1. Database Models (`database/prisma/schema.prisma`)

Key relational models managed by Prisma ORM:
- **Authentication & Security:** `User` (nullable email/phone, `emailVerified`, `role`, `accountStatus`, `tokenVersion` for instant session revocation, `lastLoginAt`, `loginCount`), `LoginHistory` (successful/failed login audit timestamps, method, IP — never stores passwords, OTPs, or JWTs), `AdminSecurityAuditLog` (email/password change & session revocation audit trail), `OtpVerification` (hashed 6-digit OTPs with expiry & attempt limits), `Wishlist`, `Review`, `TravelItinerary`, `ItineraryDay`, `ItineraryItem`, `Booking`.
- **Tourism Content:** `State` (all 28 States + 8 UTs), `City`, `Attraction`, `Hotel`, `HotelRoom`, `Airport`, `RailwayStation`, `BusStation`, `TransportRoute`, `Restaurant`, `Experience`, `TravelCircuit`.
- **Traceability & Governance:** `DataSource`, `TourismStatistic`, `SynchronizationLog`, `CorrectionSubmission`, `NewsletterSubscriber`.

### Database Commands
```bash
npm run db:generate   # Generate Prisma Client from database/prisma/schema.prisma
npm run db:push       # Sync schema to SQLite/PostgreSQL
npm run db:seed       # Seed all 36 States/UTs and demo accounts
npm run db:studio     # Open Prisma visual database browser
```

---

## 2. API Endpoints (`src/app/api/*`)

- **Authentication (`/api/auth/*`):**
  - `POST /api/auth/register` — Creates user account, hashes password with bcrypt, creates hashed Email OTP, sends via SMTP.
  - `POST /api/auth/login` — Authenticates with Email/Mobile + Password and issues signed HTTP-only JWT cookie.
  - `POST /api/auth/otp/send` & `POST /api/auth/otp/verify` — Rate-limited 6-digit Email OTP dispatch and verification.
  - `GET / PATCH /api/auth/me`, `POST /api/auth/logout` — Profile retrieval, preference updates, and sign-out.
- **Tourism Discovery:**
  - `GET /api/states`, `GET /api/states/[slug]` — All 36 regions and deep state guides + live weather.
  - `GET /api/attractions`, `GET /api/attractions/[slug]` — Filtered attractions and landmark detail view.
  - `GET /api/hotels`, `GET /api/hotels/live` — Database properties + live Amadeus hotel availability.
  - `GET /api/transport`, `GET /api/flights/live` — Airports, stations, routes, and live Amadeus flight lookup.
  - `GET /api/experiences`, `GET /api/search` — Cultural/adventure experiences and unified search.
- **Trip Planning, Personalization & Bookings:**
  - `POST /api/planner/generate`, `GET/POST /api/itineraries`, `DELETE/PATCH /api/itineraries/[id]`
  - `GET/POST/DELETE /api/wishlist`, `POST /api/reviews`, `POST /api/newsletter`, `POST /api/corrections`
  - `GET /api/bookings`, `POST /api/bookings/create-order`, `POST /api/bookings/verify` (Razorpay HMAC signature check).
- **Admin Governance & Security (`/api/admin/*`, `ADMIN` role + server-side DB verification + CSRF + rate limiting):**
  - `GET /api/admin/overview`, `GET / PATCH /api/admin/users` (paginated user search, status control), `GET /api/admin/login-analytics` (daily/weekly trends, failed attempts, audit log), `POST/PATCH/DELETE /api/admin/entities`, `PATCH /api/admin/corrections`, `POST /api/admin/sync`.
  - **Admin Credential Security (`/api/admin/security/*`, requires fresh login <= 15 mins + current password + Email OTP):**
    - `GET / POST /api/admin/security/audit` — Audit log & revoke all previous sessions (`tokenVersion` increment).
    - `POST /api/admin/security/email/request-otp` & `confirm` — Sends OTP to new email, updates email, revokes old sessions, alerts old email.
    - `POST /api/admin/security/password/request-otp` & `confirm` — Verifies current password + Email OTP, hashes with `bcryptjs`, increments `tokenVersion`, clears sessions, and sends security notification email.

---

## 4. Recommended SQLite Backup & Security Strategy

1. **Automated Online SQLite Backup (Zero Downtime):**
   Use SQLite's safe `.backup` command or a daily Windows Task Scheduler / cron script so `database/prisma/dev.db` is copied consistently without partial writes:
   ```bash
   sqlite3 database/prisma/dev.db ".backup 'backups/dev-backup-$(date +%F).db'"
   ```
   *(If `sqlite3` CLI is unavailable, stop the Node server briefly before copying `database/prisma/dev.db` so no WAL/journal writes are in flight.)*
2. **Off-Machine / Encrypted Retention:** Store rolling 7-day daily backups and 4-week weekly snapshots outside the Git repository (`backups/` is gitignored; never push `dev.db` or `.env` to GitHub).
3. **Zero-Secret Audit Logs:** `LoginHistory` records only user IDs, masked/normalized login identifiers, timestamps, methods, and outcomes (`SUCCESS` / `FAILED`) — passwords, OTP codes, and JWT tokens are never persisted in audit logs or returned to clients.

---

## 3. Environment Configuration (`.env`)

Copy `configuration/.env.example` to `.env` at the project root (already created locally; never commit `.env` to Git):
- **Required locally:** `DATABASE_URL`, `JWT_SECRET`
- **Email OTP Delivery:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (16-char Google App Password), `SMTP_FROM`
- **Optional External APIs:** `OPENWEATHER_API_KEY`, `DATA_GOV_IN_API_KEY`, `GEMINI_API_KEY`, `AMADEUS_CLIENT_ID`, `AMADEUS_CLIENT_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`
