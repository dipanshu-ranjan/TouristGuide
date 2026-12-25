# Tourist Guide India — Complete Beginner-Friendly College Presentation Guide

Welcome! This guide explains **every folder, programming language, framework, database tool, and security feature** in the **Tourist Guide India** web application in simple language so you can confidently present and explain the entire project in a college presentation or viva.

---

## 1. Project Overview (What This Website Does)

**Tourist Guide India** is a full-stack travel discovery and trip-planning web platform covering **all 28 Indian States and 8 Union Territories (36 regions)**, with deep, verified guides for **Bihar, Madhya Pradesh, Delhi (UT), Uttar Pradesh, Himachal Pradesh, and Kerala**.

Key capabilities:
- **Protected Welcome Overview & Email OTP Gate:** Visitors first see what the platform offers, then sign up with **Email OTP verification** (sent via real Gmail SMTP) or sign in directly as returning users.
- **3D Interactive Exploration & Maps:** Touch-rotatable 3D India Spatial Stage + interactive Leaflet/OpenStreetMap explorer with verified GeoJSON state boundaries.
- **Complete Tourism Database:** Tourist attractions with coordinates, entry fees, timings, photography rules, hotels, airports, railways, buses, experiences, verified reviews, and tourism statistics charts.
- **Smart AI Trip Planner & PDF Export:** Generates day-wise itineraries with estimated costs and exports downloadable PDFs.
- **Live Integrations & Payments:** Supports Amadeus live hotel/flight search, OpenWeatherMap weather, data.gov.in sync, and Razorpay checkout + signature verification.
- **Role-Based Admin Dashboard:** Admins can manage states, attractions, hotels, transport hubs, user-submitted corrections, and data-source sync status.

---

## 2. Programming Languages Used

1. **TypeScript (`.ts` and `.tsx`)**
   - JavaScript with **strict type safety** (`"strict": true` in `tsconfig.json`).
   - `.ts` files hold logic, APIs, database queries, and utilities.
   - `.tsx` files hold React UI components that combine TypeScript + HTML-like JSX markup.
2. **CSS (`globals.css` + Tailwind CSS)**
   - Controls layout, colors (Deep Forest Green, Warm Cream, Sand Beige, Gold accents), dark/light theme, and responsive mobile design.
3. **Prisma Schema Language (`schema.prisma`)**
   - Defines database tables (models), columns, relationships, and indexes cleanly without writing raw SQL by hand.
4. **JSON & GeoJSON (`.json`, `.geojson`)**
   - Stores structured configuration (`package.json`, `tsconfig.json`), verified Wikimedia image attributions (`verified-images.json`), and geographical state boundary polygons (`india-states.geojson`).

---

## 3. Frameworks & Libraries Used (Simple Explanation)

| Technology | Role in This Project | Easy One-Line Explanation for Presentation |
| :--- | :--- | :--- |
| **Next.js 15 (App Router)** | Full-stack framework | Handles both the **Frontend UI pages** and the **Backend REST API endpoints** in one unified TypeScript project. |
| **React 19** | Frontend UI library | Builds reusable interactive UI blocks (cards, search bars, forms, modals) that update smoothly without reloading the page. |
| **Tailwind CSS 3** | Styling framework | Lets us style responsive mobile and desktop layouts cleanly using utility classes. |
| **Framer Motion** | Animation library | Powers smooth transitions and interactive motion effects. |
| **Lucide React** | Icon library | Provides clean vector icons (map pins, hotels, locks, mail, compass, etc.). |
| **Prisma ORM 6** | Database layer | Safely talks to **SQLite** (local `dev.db`) or **PostgreSQL 16** using TypeScript instead of raw SQL injection-prone queries. |
| **Leaflet + OpenStreetMap** | Interactive maps | Renders real zoomable maps of India with attraction markers, boundaries, and directions links. |
| **Recharts** | Analytics charts | Draws tourism statistics charts (domestic/foreign visits, category counts) on the homepage and dashboard. |
| **jsPDF** | PDF generator | Converts a traveler's generated itinerary into a downloadable PDF document directly in the browser. |
| **jose (JWT)** | Session tokens | Creates and verifies encrypted **HS256 JWT** cookies that also work inside Next.js Edge Middleware. |
| **bcryptjs** | Password & OTP security | Hashes passwords and 6-digit Email OTP codes before saving them in the database so plain secrets are never stored. |
| **Zod** | Input validation | Checks every API request body (email format, password length, booking amounts) before touching the database. |
| **Nodemailer** | Email delivery | Connects to **Gmail SMTP (`smtp.gmail.com:465`)** using an App Password to send real 6-digit verification OTPs and booking receipts. |

---

## 4. Professional Folder Structure (Folder-by-Folder Explanation)

Because Next.js 15 App Router requires URL routes inside `src/app/` and static assets inside `public/`, our architecture keeps Next.js's entrypoints clean while separating every layer into its own dedicated folder:

```text
e:\Minor Project\
├── src/
│   ├── app/               -> Next.js URL entrypoints (Pages + /api/* HTTP routes)
│   ├── frontend/          -> UI components, types, formatting, and language utilities
│   ├── backend/           -> Server-side domain logic & geospatial helpers
│   ├── api/               -> API notes, shared validators & controller layer
│   ├── authentication/    -> Login JWT tokens, bcrypt hashing, session cookies
│   ├── database/          -> PrismaClient database connection singleton
│   ├── integrations/      -> External services (SMTP Email, Amadeus, OpenWeather, Rate Limiter)
│   └── middleware.ts      -> Security gatekeeper checking login + Email OTP verification
├── database/              -> Prisma schemas (SQLite + PostgreSQL), dev.db, seed scripts & image data
├── configuration/         -> Docker Compose, Windows start script, and .env.example template
├── docs/                  -> Detailed documentation for presentations & setup
├── tests/                 -> Automated tests using Node.js built-in test runner (no extra packages)
├── public/                -> Public static files served directly by Next.js (GeoJSON map data)
└── Root files             -> package.json, tsconfig.json, next.config.ts, tailwind.config.ts, .env (secret), README.md
```

### Detailed Purpose of Each Folder

1. **`src/app/` (Routing Layer)**
   - Contains every page URL (`/`, `/explore`, `/states/[slug]`, `/places/[slug]`, `/hotels`, `/transport`, `/experiences`, `/planner`, `/account`, `/wishlist`, `/admin`, `/login`, `/register`, `/about`, `/search`).
   - Contains `src/app/api/**/route.ts` — 30 REST API endpoints required by Next.js routing.
2. **`src/frontend/` (Frontend UI Layer)**
   - `components/`: All 18 React UI components grouped by feature (`auth`, `home`, `explore`, `states`, `places`, `maps`, `analytics`, `booking`, `layout`, `providers`, `ui`, `visuals`, `common`).
   - `utils/`: Client/shared helpers (`format.ts` for INR currency/dates, `i18n.ts` for English/Hindi UI labels, `india-states-list.ts` for all 36 States & UTs).
   - `types/`: TypeScript module declarations (`global.d.ts`).
3. **`src/backend/` (Backend Business Logic)**
   - `services/geo.ts`: Great-circle Haversine distance calculator and OpenStreetMap / Google Maps direction link builders.
4. **`src/api/` (API Layer Documentation & Shared Helpers)**
   - Documents how Next.js `src/app/api/` endpoints connect cleanly to `backend/`, `authentication/`, `database/`, and `integrations/`.
5. **`src/authentication/` (Security & Identity)**
   - `session-token.ts`: Edge-compatible JWT creation & verification using `jose`.
   - `auth.ts`: Password hashing (`bcryptjs`), HTTP-only cookie management (`tgi_session`), and `getCurrentUser()`.
   - Works together with **`src/middleware.ts`**, which blocks unauthenticated or unverified users from protected pages and redirects them to Sign Up / Sign In.
6. **`src/database/` & `database/` (Data Persistence Layer)**
   - `src/database/prisma.ts`: Reusable PrismaClient instance (prevents creating duplicate DB connections during hot reload).
   - `database/prisma/schema.prisma`: SQLite schema used locally (`dev.db`).
   - `database/prisma/schema.postgresql.prisma`: Ready-to-use PostgreSQL production schema.
   - `database/prisma/seed.ts` + `seed-data/`: Populates all 36 Indian States/UTs, 6 flagship deep-dive guides, verified Wikimedia image attributions, transport hubs, hotels, experiences, and demo accounts.
   - `database/data/verified-images.json`: Verified Wikimedia image URLs and attribution metadata.
7. **`src/integrations/` (Third-Party APIs & Reliability)**
   - `notifications.ts`: Real Gmail SMTP Email OTP & booking confirmation email sender using Nodemailer.
   - `amadeus.ts`: Live Hotel & Flight API search with OAuth2 token caching and retry logic.
   - `providers.ts`: OpenWeatherMap live weather, data.gov.in sync status, Razorpay readiness checks.
   - `cache-rate-limit.ts`: In-memory response caching, IP rate limiting (protects OTP & login endpoints from abuse), and retry logic.
8. **`configuration/`**
   - `docker-compose.yml`: One-command PostgreSQL 16 database container for production/local PG testing.
   - `start-website.bat`: Double-click Windows launcher.
   - `.env.example`: Safe template showing which environment variables exist (never contains real secrets!).
9. **`tests/`**
   - Uses Node.js's native `node:test` runner via `npm test` to verify JWT session tokens and geospatial calculations cleanly without bloating `node_modules`.
10. **`.env` (Root — Private & Git-Ignored)**
    - Holds `DATABASE_URL`, `JWT_SECRET`, `SMTP_USER`, `SMTP_PASS`, and optional API keys (`AMADEUS_*`, `RAZORPAY_*`, `OPENWEATHER_API_KEY`). Listed in `.gitignore` so secrets are never pushed to GitHub.

---

## 5. How Everything Connects at Runtime (Request Flow)

```text
User Browser (React UI in src/frontend/)
   │
   ▼ HTTP Request
Next.js Middleware (src/middleware.ts)
   │  └─ Checks JWT cookie via src/authentication/session-token.ts
   ▼
Page or REST API Route (src/app/ or src/app/api/*)
   ├─► Auth Check      -> src/authentication/auth.ts (Prisma + bcryptjs + JWT)
   ├─► Database Query  -> src/database/prisma.ts -> SQLite (database/prisma/dev.db) / PostgreSQL
   ├─► Business Logic  -> src/backend/services/*
   └─► External APIs   -> src/integrations/* (Gmail SMTP, Amadeus, Weather, Razorpay)
```

---

## 6. Presentation Demo Script (2-Minute Walkthrough)

1. **Show Welcome Gate (`/`):** Explain how unverified users first see a brief platform overview and must verify via **Email OTP** (stored hashed in `OtpVerification` and emailed via Nodemailer SMTP) before entering.
2. **Sign In & Explore 3D Globe (`/explore` & `/states`):** Rotate the 3D India stage, click **Bihar / Kerala / Himachal Pradesh**, and show the GeoJSON Leaflet map + UNESCO sites + ASI fees.
3. **Show Hotels, Transport & Trip Planner (`/hotels`, `/transport`, `/planner`):** Filter stays, estimate distance between hubs, build a day-wise itinerary, and download a PDF.
4. **Show Backend Architecture & Database (`database/prisma/schema.prisma` + `/admin`):** Mention 20+ normalized database models, RBAC (`ADMIN` vs `USER`), and real external API integrations with verified fallbacks.
