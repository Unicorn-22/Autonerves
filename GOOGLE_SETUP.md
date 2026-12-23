# Google Maps and Google Sign-In setup (both optional)

Without these, the app uses OpenStreetMap for maps and email/password for sign-in.

## Google Maps
1. In Google Cloud Console, create a project and enable billing.
2. Enable **Maps JavaScript API** and **Geocoding API**.
3. Credentials > Create API key. Restrict it to HTTP referrers (`http://localhost:5173/*` and your domain) and to those two APIs.
4. Put it in `client/.env`: `VITE_GOOGLE_MAPS_API_KEY=your-key`
5. Restart `npm run dev`. If Google rejects the key, the app falls back to OpenStreetMap.

"Directions" links open Google Maps and need no key.

## Google Sign-In (buyers and dealers)
1. Configure the OAuth consent screen (add yourself as a test user while in testing).
2. Credentials > Create OAuth client ID > Web application.
3. Authorised redirect URI: `http://localhost:5000/api/auth/google/callback`
4. In `server/.env`:

```
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
CLIENT_URL=http://localhost:5173
```
5. Restart the backend. The Google buttons become active.

A new Google user gets the role of the page they started from. An existing account keeps its role.
