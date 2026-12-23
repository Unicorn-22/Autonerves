# AUTONERVES upgrade implementation report

Date: 2026-11-06

## Implemented in the active project

- Removed the active NHTSA Variables page, route, navbar link, and footer link.
- Added vehicle fields for variants, body type, price/source provenance, update date, safety equipment, images, and technical specifications. Sample seed prices/specifications remain explicitly marked demo/unverified.
- Added query filters and sorting in the vehicle listing API and UI (brand, price, fuel, transmission, body type, year, mileage, seats, horsepower, latest, price, views).
- Added showroom demo/active metadata, showroom code, postal code, optional validated GeoJSON coordinates, and dealer assignment on user accounts.
- Added backend role checks for Super Admin (`admin`), showroom admin (`dealer`), and customer (`buyer`). Public registration now creates customers only. Super Admin can create showroom admin credentials and activate/deactivate user accounts.
- Added activity, search history, enquiry, favourite, comparison, variant, and showroom inventory models and APIs.
- Added consent-gated browsing analytics, showroom-scoped dashboards, overall admin metrics, daily activity aggregation, and showroom performance aggregation.
- Added customer enquiry submission and status view, showroom enquiry management, saved cars, and server-persisted comparisons.
- Rebuilt the showroom locator using Leaflet/OpenStreetMap. It lists demo locations as unverified and only plots non-demo showrooms with valid coordinates; nearby search uses the real geospatial query.
- Added configurable API/CORS/frontend environment variables and refreshed run documentation.

## Database models / collections

`User`, `Showroom`, `Vehicle` (existing `vehicles-finder` collection), `CarVariant`, `ShowroomInventory`, `SearchHistory`, `ActivityLog`, `Enquiry`, `Favourite`, and `Comparison`.

## Validation actually completed

- Backend JavaScript syntax check (`node --check` for all active server `.js` files): **PASS**.
- Frontend JSX/JavaScript syntax transpile check using the globally installed TypeScript parser: **PASS**.
- Active frontend NHTSA route/import/navigation references: **none found**.
- Relative import scan: no active missing imports found; one commented-out image import in the pre-existing Home page is not an active dependency.

## Not tested / remaining

- `npm ci` timed out for both client and server in this execution environment. The frontend build could not run because Vite was therefore not installed (`vite: not found`).
- MongoDB server/client binaries were not available in this environment. Database connection, seeding, index creation, and API integration were not run.
- No browser session was available for end-to-end checks. Login roles, showroom isolation, map tiles, search, enquiries, dashboards, and favourites still require runtime testing against a configured MongoDB instance.
- The uploaded project contained no verified live Indian-market source feed. Seed vehicle prices/specifications and showroom coordinates are demo records; no current prices or safety ratings have been asserted as verified. Replace them with source-backed records before production.
- Configure real secrets, allowed CORS origins, and optional Google OAuth credentials before deployment.

The upgrade report deliberately distinguishes static validation from features that still need runtime testing.
