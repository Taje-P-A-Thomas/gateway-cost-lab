# Gateway Cost Lab

![CI](https://github.com/Taje-P-A-Thomas/gateway-cost-lab/actions/workflows/ci.yml/badge.svg)

Compare Caribbean and global payment gateways side by side, with processing fees, FX spreads and settlement delays in JMD and USD.

**Live demo:** https://taje-fintech-fx-simulator.vercel.app  
**Portfolio pillar:** Data & Governance  
**More of my work:** [all projects](https://github.com/Taje-P-A-Thomas?tab=repositories)

![Screenshot](docs/screenshot.jpg)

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
| **Architecture** | Browser → Next.js 15 App Router on Vercel (React Server Components and Server Actions) → fee, FX spread and settlement cost model → shared core: cookie sessions with scrypt-hashed passwords → Neon Postgres (own table prefix) |

## Accessibility and quality

- Every field has a name a screen reader reads out, including the fields inside tables.
- A "Skip to content" link, a clear keyboard focus ring, and dialogs that keep focus inside until you close them.
- Text colours meet contrast guidelines, and buttons are at least 40 px tall on phones.
- Loading, error and "page not found" screens, so nothing ever shows a blank page.
- A share image and preview text for links posted in chats and social apps.
- Security headers (HSTS, no-sniff, frame and referrer rules) on every response.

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

Sign-in uses the database, so no other key is needed. The app's tables have their own prefix, so it can share a database with my other apps.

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
