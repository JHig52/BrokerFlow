# BrokerFlow

A lead and pipeline management web app for independent Philippine real estate agents.

## What it does

Core beta features:

- **Pipeline board** — Kanban-style deal tracking across 8 stages (from new lead through reservation, financing, and turnover), with drag-and-drop and filtering by developer/stage.
- **Contacts & CRM** — searchable contact records with a structured interaction log (calls, visits, messages) and next-action follow-up reminders.
- **Deal detail & documents** — per-deal client/property info, activity timeline, and a document checklist that adapts to financing type (bank loan, in-house, Pag-IBIG).
- **Manual inventory** — property listing inventory with manual entry and verification tracking.
- **Commission calculator** — computes net commission (gross → co-broker split → withholding tax → VAT) with PDF export, kept private to each agent.
- **Follow-up reminders** — free, no gating.
- **Email OTP + Google sign-in** — Supabase auth, with row-level security so each agent only sees their own data.

## Tech stack

- **Next.js (App Router) + React** — server-rendered UI, API routes, and client components.
- **Supabase** — Postgres database, email OTP + Google OAuth authentication, and row-level security policies. The app uses API calls and polling, not realtime subscriptions.
- **Vercel** — hosting and deployment.

## Status

Free closed beta. No payments or subscriptions are active — the product is 100% free for all beta users.

## Screenshots

| Pipeline board | Inventory |
| --- | --- |
| ![Pipeline board](docs/screenshots/pipeline.png) | ![Inventory](docs/screenshots/inventory.png) |

| New deal | Features |
| --- | --- |
| ![New deal form](docs/screenshots/new-deal.png) | ![Features overview](docs/screenshots/features.png) |
