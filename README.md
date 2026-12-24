# Tourist Guide India — Full-Stack Travel Discovery Platform

A production-ready full-stack travel discovery platform covering **Bihar**, **Madhya Pradesh**, **Delhi (UT)**, **Uttar Pradesh**, **Himachal Pradesh**, and **Kerala**, built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM**, **Leaflet + OpenStreetMap**, **Recharts**, and **jsPDF**.

## Local Quick Start (SQLite out-of-the-box)

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

### Seeded Accounts for Testing
- **Admin Curator**: `admin@touristguideindia.in` / `Admin@India2026`
- **Traveler**: `ananya.traveler@touristguideindia.in` / `Traveler@India2026`

## Switching to PostgreSQL

1. Start PostgreSQL locally or via Docker:
   ```bash
   docker compose up -d
   ```
2. Update `DATABASE_URL` in `.env` (see `.env.example`).
3. Replace `prisma/schema.prisma` with `prisma/schema.postgresql.prisma`:
   ```bash
   cp prisma/schema.postgresql.prisma prisma/schema.prisma
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

## Optional Third-Party API Credentials
All optional APIs gracefully fall back to verified static/database references if credentials are omitted:
- `OPENWEATHER_API_KEY`: Live weather at destination capitals (`src/lib/integrations/providers.ts`)
- `DATA_GOV_IN_API_KEY`: Live OGD India dataset synchronization
- `GEMINI_API_KEY`: Optional AI trip planner narrative enrichment
- `AMADEUS_CLIENT_ID` & `AMADEUS_CLIENT_SECRET`: Live hotel offers
