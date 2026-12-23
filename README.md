# AUTONERVES — upgraded existing project

MERN application: React 19 + Vite + Tailwind CSS, Express 5, MongoDB/Mongoose, JWT authentication, Google Maps (optional) with a Leaflet/OpenStreetMap fallback.

## Run locally

Prerequisites: Node.js 20+, npm, and MongoDB running locally or a MongoDB connection string.

1. Configure the backend:
   ```bash
   cd server
   cp .env.example .env
   ```
   Set `MONGODB_URI`, `JWT_SECRET`, and `SESSION_SECRET` to your own values. Do not commit `.env`.
2. Install and seed demo data:
   ```bash
   npm ci
   npm run seed
   npm start
   ```
   API default: `http://localhost:5000`.
3. In another terminal:
   ```bash
   cd client
   cp .env.example .env
   npm ci
   npm run dev
   ```
   Vite default: `http://localhost:5173`.

## Environment variables

Backend (`server/.env`):
- `PORT` — API port (default 5000)
- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` — long random JWT signing secret
- `SESSION_SECRET` — separate long random session secret; required for Passport session/OAuth
- `NODE_ENV` — development or production
- `CORS_ORIGIN` — comma-separated allowed frontend origins (for local development: `http://localhost:5173`)
- `CLIENT_URL` — frontend redirect target for OAuth (default `http://localhost:5173`)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — optional Google OAuth credentials

Frontend (`client/.env`):
- `VITE_API_URL` — API base URL, default `http://localhost:5000/api`
- `VITE_GOOGLE_MAPS_API_KEY` — optional; enables Google Maps (see GOOGLE_SETUP.md)
- `VITE_CONTACT_EMAIL`, `VITE_CONTACT_PHONE` — optional; shown on the Contact page

Backend also accepts `GOOGLE_CALLBACK_URL`.

## Accounts and roles

- **Buyer**: `/register`, `/login`
- **Showroom dealer**: `/dealer/register`, `/dealer/login`, then register one showroom (with a map pin) from the dashboard
- **Admin**: created by the seed script only

Demo accounts from `npm run seed` (change or delete before going online): `admin@example.com` / `admin123`, `dealer@example.com` / `password123`, `buyer@example.com` / `buyer123`.

## Marketplace

Five categories with their own subcategories, filters and dealer upload fields: Cars, Bikes, Cycles, EV Cars, EV Two-Wheelers. Definitions live in `server/config/categories.js` and `client/src/config/categories.js`; keep the two in step. Records created before this upgrade are matched to a category automatically, so no migration is needed.

Nearby search uses MongoDB `$geoNear` on a `2dsphere` index (default 100 km, up to 100,000 km). Seeded demo showrooms are deliberately excluded, so the results stay empty until a real location is pinned.

Uploaded photos are stored in `server/uploads/`; back this folder up.

Tests: `cd server && npm test`

## Images

`client/public/images/brand/` holds the logo, hero and category pictures taken from the supplied screenshots. Replace them (same file names) with higher-resolution images that you have the right to use.

## Data quality

The seed script is non-destructive: it adds missing demo records and does not clear existing dealer inventory. The bundled seed data is demo data. Its prices/specifications and sample showroom locations are not verified live market listings. Demo cars are marked `isDemo` / `priceIsDemo`, with source metadata. Demo showroom coordinates are not displayed as real map pins. Add verified market records and real showroom coordinates before production use. Safety ratings are not inferred or fabricated.

## Important production follow-ups

- Add dealer verification/approval: anyone can currently sign up as a dealer.
- Rotate all demo passwords and configure strong secrets.
- Add HTTPS, production CORS allowlists, rate limiting, audit/retention policies, and email verification.
- Complete full browser/API testing against your own MongoDB instance and real showroom data.
- Configure OAuth credentials only if Google login is required.
