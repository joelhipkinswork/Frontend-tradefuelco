# Trade Fuel — client dashboard

Next.js 16 (App Router) + React 19 + Tailwind CSS 4 dashboard for Trade Fuel clients:
leads, calls, appointments, campaigns, websites, reviews, reports, team, billing and settings.

It talks only to the Trade Fuel API gateway (NestJS backend, separate repo).

## Run locally

```bash
pnpm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL, optional NEXT_PUBLIC_GOOGLE_CLIENT_ID
pnpm dev                     # http://localhost:4300
```

The backend gateway must be running (default http://localhost:4400) and allow this origin in `CORS_ORIGINS`.

## Data

Every screen runs on the API. `src/lib/store.ts` loads the whole business (`GET /crm/workspace`) and holds every change.
Texting, online payments, social accounts, ad accounts and AI aren't connected yet; the screens say so.

## Structure

```
src/app/(auth)/        login, register, forgot-password, reset-password
src/app/(app)/         signed-in screens (shell: sidebar, top bar, ⌘K menu)
src/components/ui      buttons, cards, inputs, tables, menus, sheets, dialogs
src/components/charts  Recharts wrappers (trend, bars, sparkline)
src/lib/api.ts         API client: in-memory access token, refresh token in localStorage, retry on 401
src/lib/store.ts       the business's data and every change to it
src/lib/stats.ts       chart numbers counted from that data
src/lib/auth.tsx       auth context
src/lib/nav.ts         sidebar items + role filters
src/lib/types.ts       API types (copied from the backend's shared-types)
```
