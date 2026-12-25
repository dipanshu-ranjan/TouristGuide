# API Layer Notes

In **Next.js 15 App Router**, HTTP endpoints (`/api/*`) must physically reside under `src/app/api/**/route.ts`.

All 30 route handlers under `src/app/api/` delegate directly to the modular layers:
- `src/authentication/` — Session JWT signing/verification, bcrypt hashing, cookies
- `src/database/` — Prisma ORM database singleton
- `src/integrations/` — Nodemailer SMTP, Amadeus Hotels/Flights, OpenWeatherMap, data.gov.in, rate limiting & caching
- `src/backend/services/` — Geospatial calculations and domain helpers

This `src/api/` directory is reserved for shared API validators, response helpers, and controller abstractions without breaking Next.js `/api/*` routing.
