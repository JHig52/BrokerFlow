# BrokerFlow

A lead and pipeline management web app for independent Philippine real estate agents.

## What it does

- **Pipeline board** — Kanban-style deal tracking across 8 stages (from new lead through reservation, financing, and turnover), with drag-and-drop and filtering by developer/stage.
- **Contacts & CRM** — searchable contact records with a structured interaction log (calls, visits, messages) and next-action follow-up reminders.
- **Deal detail & documents** — per-deal client/property info, activity timeline, and a document checklist that adapts to financing type (bank loan, in-house, Pag-IBIG).
- **Inventory management** — property listing inventory with CSV import, manual verification tracking, and one-tap sharing.
- **Broker & team sharing** — shareable broker invite links with a read-only summary view, plus team invites and membership management.
- **Commission calculator** — computes net commission (gross → co-broker split → withholding tax → VAT) with PDF export, kept private to each agent.
- **Subscriptions & billing** — LemonSqueezy for card subscriptions, plus a manual GCash unlock flow with admin verification.
- **Phone OTP auth** — Supabase phone-based one-time-password login, with row-level security so each agent only sees their own data.

## Tech stack

- **Next.js (App Router) + React** — server-rendered UI, API routes, and client components.
- **Supabase** — Postgres database, phone OTP authentication, and row-level security policies.
- **Vercel** — hosting and deployment.

## Status

Deployed and functional; pre-revenue, actively iterating.

## Screenshots

| Pipeline board | Inventory |
| --- | --- |
| ![Pipeline board](docs/screenshots/pipeline.png) | ![Inventory](docs/screenshots/inventory.png) |

| New deal | Features |
| --- | --- |
| ![New deal form](docs/screenshots/new-deal.png) | ![Features overview](docs/screenshots/features.png) |
