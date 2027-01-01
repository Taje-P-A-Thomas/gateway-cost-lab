# Gateway Cost Lab

![CI](https://github.com/Taje-P-A-Thomas/gateway-cost-lab/actions/workflows/ci.yml/badge.svg)

Compare Caribbean and global payment gateways side by side, with processing fees, FX spreads and settlement delays in JMD and USD.

Designed and Developed by Tajé Pierre André Thomas.

**Live demo:** https://taje-fintech-fx-simulator.vercel.app  
**Portfolio pillar:** Data & Governance  
**More of my work:** [all projects](https://github.com/Taje-P-A-Thomas?tab=repositories)

## Screenshots

![Compare gateways: what each sale really costs after fees, FX spread and waiting for cash](docs/screenshots/compare.jpg)
_Compare gateways: what each sale really costs after fees, FX spread and waiting for cash._

![Settlement calendar: when the money from each gateway lands](docs/screenshots/settlement.jpg)
_Settlement calendar: when the money from each gateway lands._

![Your account: details, data download as JSON or CSV, and recent activity](docs/screenshots/account.jpg)
_Your account: details, data download as JSON or CSV, and recent activity._

## The problem

Merchants rarely see the true cost of a payment once processing fees, FX spreads, bank conversion and settlement delays are added up.

## What it does

Model fees and FX for your own sales mix across editable gateway profiles, save scenarios for each line of business, log the JMD/USD rate and see on a calendar when cash lands.

- Side-by-side fee and FX comparison for any ticket size
- Your own gateway profiles, fully editable
- Saved scenarios for each line of business
- JMD/USD rate log with history chart
- Settlement calendar showing when cash arrives

## Who it's for

Merchants, fintech founders and finance teams in Jamaica and the Caribbean.

## How it works

Model fees and FX for your own sales mix across editable gateway profiles, save scenarios for each line of business, log the JMD/USD rate and see on a calendar when cash lands.

## Built with

| | |
|---|---|
| **Languages** | JavaScript (JSX), SQL, CSS |
| **Tools** | Next.js 15 (App Router), React 19, Server Actions, Route Handlers, Neon Postgres (pg), shared @pillar/core package (sign-in, database, SVG charts), Vercel, fee and FX cost model, SVG charts |
| **Architecture** | Browser → Next.js 15 App Router on Vercel (React Server Components and Server Actions) → fee, FX spread and settlement cost model → shared core: hashed cookie session tokens, scrypt-hashed passwords, activity log and owner view → Neon Postgres (own table prefix) |

## Accessibility and quality

- Every field has a name a screen reader reads out, including the fields inside tables.
- A "Skip to content" link, a clear keyboard focus ring, and dialogs that keep focus inside until you close them.
- Text colours meet contrast guidelines, and buttons are at least 40 px tall on phones.
- Loading, error and "page not found" screens, so nothing ever shows a blank page.
- A share image and preview text for links posted in chats and social apps.
- Security headers (HSTS, no-sniff, frame and referrer rules) on every response.

## Accounts, owner view and your data

- **Accounts.** Email and password sign-up (scrypt with a salt per password), or one tap on the shared demo account. The session cookie holds a random 32-byte token and the database keeps only its SHA-256 hash; sessions last 30 days. Wrong passwords are limited per email (5) and per address (20) in 15 minutes, counted in Postgres.
- **Your records only.** Every API route needs a signed-in account and looks records up together with the account's id, so nobody can read or change someone else's rows (a test checks every route for this).
- **Your account** (`/account`): change your name, download everything you saved (one JSON file, or a CSV per table), see your recent activity, sign out other devices, or delete the account and all its data.
- **Owner view** (`/admin`): accounts with their role, records and last visit, recent activity across the app, rows per table and data-health checks (database response time, demo freshness, old sessions, sign-in lockouts). Owners can change roles. The demo account sees a read-only version with every other person's name and email hidden.
- **Activity log.** Every sign-in, sign-out and change through the API is written to `fx_activity` (what and when, never passwords, tokens or form contents). The newest 500 entries per account are kept, for 90 days.
- **When the database is away,** the sign-in page and every save say so plainly instead of failing silently, and requests time out after 25 seconds with a clear message.

### Colour

One primary button colour (the brand, solid, with white text at 4.5:1 contrast or better), green only for done or confirmed, amber for pending or needs a look, red only for errors and delete buttons, and calm white or grey for everything else. A test checks every brand colour against these rules. Brand colour moved from emerald `#047857` to deep teal `#0b6b62` (and `#065f46` → `#09564e`), so the main buttons stand apart from the green used for "done" and "confirmed".

### Data model

Shared tables: `fx_users` (email, name, password hash, `role` = member or owner, last seen), `fx_sessions` (token hash, expiry), `fx_login_attempts` and `fx_activity`. This app's own tables, each tied to an account:

| Table | Holds |
|---|---|
| `fx_gateways` | Gateways |
| `fx_scenarios` | Scenarios |
| `fx_rates` | Exchange rates |

### API

| Method | Path | Who |
|---|---|---|
| GET | `/api/compare` | signed in, own records only |
| GET, POST | `/api/gateways` | signed in, own records only |
| PATCH, DELETE | `/api/gateways/:id` | signed in, own records only |
| GET | `/api/health` | public |
| GET, POST | `/api/rates` | signed in, own records only |
| DELETE | `/api/rates/:id` | signed in, own records only |
| GET, POST | `/api/scenarios` | signed in, own records only |
| PATCH, DELETE | `/api/scenarios/:id` | signed in, own records only |
| GET | `/api/account/export?format=json` or `?format=csv&table=<name>` | signed in, own records only |

## Outcome

The real cost of every payment, so a business can pick the right gateway and plan its cash. Concept app: every company, person and figure in the demo is fictional.

## Checks

`npm run lint`, `npm run format:check`, `npm run typecheck` (JSDoc type check) and `npm test` (unit tests of the calculations and of sign-in) run anywhere.
`npm run build && npm run test:smoke` starts the app against a Postgres `DATABASE_URL` and opens every page.
GitHub Actions runs all of these on every push.

## Run it on your own computer

You need Node.js 20 or newer and a Postgres database (a free Neon one works).

```bash
npm install
cp .env.example .env.local    # then put your connection string in it
npx next dev -p 3103
```

Open http://localhost:3103 and press **Explore the demo account**. The app creates its own tables on first use and builds the demo account the first time someone opens it.

## Deploy on Vercel + Neon

1. In Neon, create a project, press **Connect**, turn on **Connection pooling** and copy the connection string (the host has `-pooler` in it).
2. In Vercel, import this repository as a new project. Leave **Root Directory** empty; Next.js is detected automatically.
3. Add one environment variable, `DATABASE_URL`, with the Neon string, and deploy.

Sign-in uses the database, so no other key is needed. Optionally, set `ADMIN_EMAILS` (comma-separated account emails) to choose who gets the owner view. Optionally, set `ADMIN_EMAILS` (comma-separated account emails) to choose who gets the owner view. The app's tables have their own prefix, so it can share a database with my other apps.

## Code layout

```
app/              pages, server actions and API routes (Next.js App Router)
components/       this app's React components
lib/              this app's logic and database helpers
packages/core/    shared core: sign-in, database helper, charts, formatting and styles
```

`packages/core` is the same small library all ten of my data and venture apps use, copied in so this repo stands alone.

## Licence

All rights reserved. Copyright (c) 2026 Tajé Pierre André Thomas. The code is published so people can read it; copying, modifying, distributing or using it needs his written permission. See [LICENSE](LICENSE).
