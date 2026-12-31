# Raj Drives

Catalogue and request form for a small car rental business. No online payments: the owner closes every deal on call or WhatsApp.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

- Customers: `/`
- Owner: `/owner` (password `rajdrives123` in dev only)

Production: `OWNER_PASSWORD=... npm run build && OWNER_PASSWORD=... npm start`. Environment variables are listed in `.env.example`.

Data lives in `./.data` (embedded Postgres) unless `DATABASE_URL` is set. Back up whichever you use. It holds licence photos.

## What's in it

**Customer:** car-assembly loader, one search card (pickup, optional destination, date and time, days) with suggested days and popular trips, results with prices and a route map when a destination is set, then contact details and licence photo. Request status link, share and cancel, installable app, offline screen.

**Owner:** push notifications, one-tap call and prefilled WhatsApp, licence viewer, statuses, double-booking protection, repeat and fake number warning, notes and final amount, search, dashboard, CSV export, car management with photos, business settings.

## Rules worth knowing

- Price = the car's per-day rate × days. Every started 24 hours counts as a day (25 hours = 2 days). Distance does not affect it. The server computes it.
- Only **Confirmed** bookings block a car.
- Licence photos are erased 30 days after a request is completed, cancelled or marked fake (runs when the owner opens the request list).

## Before going live

1. Set a strong `OWNER_PASSWORD`.
2. In Settings, set the real phone, WhatsApp and office location. The office defaults to Tandur, Telangana; the phone numbers are placeholders.
3. Replace the test cars and rates, and delete the demo bookings.
4. Serve over HTTPS (push and install need it), behind a proxy that sets `X-Forwarded-For` (rate limiting relies on it).
5. Serverless hosting (e.g. Vercel) needs `DATABASE_URL`; the embedded database needs a normal server with a persistent disk. Serverless also caps upload size, and resets the in-memory rate limits.
6. Maps use the free public Photon, OSRM and OpenStreetMap tile services. They have fair-use limits and no uptime guarantee.
7. On iPhone the owner must add `/owner` to the home screen before turning on notifications.

`npm test` runs the pricing, time, phone and upload-check tests.
