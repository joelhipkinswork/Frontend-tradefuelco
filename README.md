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

## What's live vs sample data

- **Live on the API**: sign in, register, Google sign-in, forgot/reset password, token refresh,
  profile, change password, sign out everywhere, Users admin (ADMIN/STAFF).
- **Sample data** in `src/lib/mock.ts` until the matching backend services exist: Overview,
  Leads, Calls, Appointments, Campaigns, Websites, Reviews, Reports, Team, Billing, Clients.

## Structure

```
src/app/(auth)/        login, register, forgot-password, reset-password
src/app/(app)/         signed-in screens (shell: sidebar, top bar, ⌘K menu)
src/components/ui      buttons, cards, inputs, tables, menus, sheets, dialogs
src/components/charts  Recharts wrappers (trend, bars, sparkline)
src/lib/api.ts         API client: in-memory access token, refresh token in localStorage, retry on 401
src/lib/auth.tsx       auth context
src/lib/nav.ts         sidebar items + role filters
src/lib/types.ts       API types (copied from the backend's shared-types)
```
