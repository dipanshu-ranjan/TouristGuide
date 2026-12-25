# Tourist Guide India — Full-Stack Travel Discovery Platform

A production-ready full-stack travel discovery platform covering **all 28 Indian States and 8 Union Territories (36 regions)** with deep-dive guides for **Bihar**, **Madhya Pradesh**, **Delhi (UT)**, **Uttar Pradesh**, **Himachal Pradesh**, and **Kerala**, built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, **Prisma ORM**, **Leaflet + OpenStreetMap**, **Recharts**, and **jsPDF**.

## Project Folder Structure

- `src/app/` — Next.js App Router pages and `/api/*` REST route handlers
- `src/frontend/` — Reusable UI components (`components/`), utilities (`utils/`), and types (`types/`)
- `src/backend/` — Server-side services and geospatial utilities (`services/geo.ts`)
- `src/api/` — API architecture notes & shared validator/controller boundary
- `src/authentication/` — Edge-safe `jose` JWT tokens (`session-token.ts`) and bcrypt/cookie helpers (`auth.ts`)
- `src/database/` — PrismaClient singleton (`prisma.ts`)
- `src/integrations/` — Gmail SMTP (`notifications.ts`), Amadeus Hotels/Flights, Weather, data.gov.in, rate limiting & caching
- `database/` — Prisma schemas (`schema.prisma`, `schema.postgresql.prisma`), SQLite DB, seed scripts, and verified image metadata
- `configuration/` — `docker-compose.yml`, `start-website.bat`, and `.env.example`
- `tests/` — Automated tests (`node:test` via `tsx --test`)
- `docs/` — Beginner-friendly college presentation guide (`docs/PROJECT_GUIDE.md`) and API/DB reference (`docs/API_AND_DATABASE.md`)

## Local Quick Start (SQLite out-of-the-box)

```bash
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

### Seeded Accounts for Testing
- **Traveler:** `ananya.traveler@touristguideindia.in` / `Traveler@India2026`
- **Admin Curator:** Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env` before running `npm run db:seed` (default hardcoded admin passwords are disabled in production). Update your Admin email and password anytime inside `/admin` -> **Admin Security**.

## Running Tests & Production Build

```bash
npm test
npm run build
npm run start
```

## Switching to PostgreSQL

1. Start PostgreSQL locally or via Docker:
   ```bash
   docker compose -f configuration/docker-compose.yml up -d
   ```
2. Update `DATABASE_URL` in `.env` (see `configuration/.env.example`).
3. Replace `database/prisma/schema.prisma` with `database/prisma/schema.postgresql.prisma`:
   ```bash
   cp database/prisma/schema.postgresql.prisma database/prisma/schema.prisma
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

## Documentation

- See [docs/PROJECT_GUIDE.md](docs/PROJECT_GUIDE.md) for a beginner-friendly explanation of every folder, language, and framework (ideal for college presentations).
- See [docs/API_AND_DATABASE.md](docs/API_AND_DATABASE.md) for API routes, Prisma models, and environment variables.
