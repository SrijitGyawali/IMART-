# iMart

Storefront and back-office for iMart, a phone shop in Amarpath, Butwal —
built with Next.js (App Router), TypeScript, Tailwind CSS, and Supabase.

## Stack

- **Next.js 16** (App Router, Turbopack) + React 19
- **Supabase** — Postgres, Auth, Storage
- **Tailwind CSS 4** for styling
- Home page motion: **GSAP** + ScrollTrigger (scroll film, transitions), **Three.js** via
  React Three Fiber / Drei (the 3D phone), **Anime.js** (UI and entrance motion),
  **StringTune** (smooth scroll, magnetic buttons, parallax)
- **Zod** for form/server-action validation

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in your Supabase project's values
npm run dev
```

Then run the SQL migrations in `supabase/migrations/` (see that folder's
README for order) against your Supabase project before using the app —
nothing in Supabase is provisioned automatically.

## Repair requests and WhatsApp alerts

After applying migration 09, customers can request a repair appointment from
the homepage. Staff review repair requests and new online orders under
`/admin/notifications`. A repair request records a preferred date and time.
Staff call the customer before marking the appointment confirmed.

To enable automatic WhatsApp alerts, configure these server-side variables in
Vercel or `.env.local`:

- `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` for the Meta
  WhatsApp Business sender.
- `WHATSAPP_ALERT_TO` for the opted-in staff recipient, with the country code.
- `WHATSAPP_ALERT_TEMPLATE` for an approved template with two positional
  body parameters in this order: event type and reference. Example template
  body: `iMart received a new {{1}}. Reference {{2}}. Open Admin Notifications for details.`
- Set `WHATSAPP_ALERT_LANGUAGE` if the approved template uses a language
  other than `en_US`. Set `WHATSAPP_GRAPH_VERSION` to override the default.

Checkout and repair requests attempt WhatsApp delivery after saving. If
provider configuration is missing or a message is rejected, the event remains
in the admin inbox. Staff can send a queued or rejected alert from there once
the configuration is ready. An unconfirmed attempt is shown separately to
avoid sending the same alert twice. Alert messages include the event type and
store reference. Customer contact details remain in the admin panel.

## Project structure

```
src/
  app/
    (store)/        # public storefront — home, products, cart, checkout
    admin/           # staff back office (Supabase-Auth gated)
  components/        # shared UI: navbar, footer, cart, product card
    landing/         # the cinematic home page: 3D phone, scroll film, store sections
  lib/
    supabase/        # browser/server/service Supabase clients
    types.ts         # shared TypeScript types mirroring the DB schema
    validation.ts     # Zod schemas for every form/server action
    queries.ts        # read queries shared across pages
    format.ts         # price/invoice/order number formatting
supabase/
  migrations/         # hand-run SQL migrations, numbered in order
public/
  models/             # optimized 3D phone model
  renders/            # pre-rendered phone stills (poster and low-power fallback)
```

## Checks

```bash
npm run lint && npx tsc --noEmit   # lint + types
npm run build                      # production build
```

## What's implemented

- **Storefront**: browsing, cart, checkout (COD or QR), order confirmation, newsletter signup
- **Admin — Orders**: view and update status on storefront orders
- **Admin — Inventory**: full product CRUD with brand/SKU/barcode/IMEI-tracking, low-stock alerts, manual stock adjustment
- **Admin — Suppliers**: basic CRUD
- **Admin — Sales / POS**: in-store sale creation, discounts, tax, multiple payment methods, printable invoices, returns, sales history with daily/monthly totals and profit

Not yet built: Repairs, Purchasing, Expenses, a dedicated Customers module,
a Dashboard, exportable reports, role-based permissions enforcement,
notifications, and global search. Schema for most of these already exists
in `supabase/migrations/03_erp_schema.sql`.

## Deployment

Deploys as a standard Next.js app (e.g. on Vercel). Set the same environment
variables from `.env.example` in your hosting provider's dashboard — never
commit `.env.local`.
