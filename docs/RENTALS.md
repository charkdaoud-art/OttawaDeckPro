# Rentals storefront (Phase 1)

Built to the ODP rentals handoff doc, version 1.1 (Dec 10, 2026). The CRM is the single source of truth; the website only displays it.

## How it works
- `/rentals`, `/rentals/{category}`, `/rentals/{product}` and `/rentals/sitemap.xml` are rendered by the Node server (`server/rentals.mjs`) on each visit, not by the static build. Caddy routes `/rentals*` to it.
- The header, footer, styles and tracking come from `rentals-shell.html`, written by the production build (`src/build.tsx`) and copied into the server image. Templates: `server/rentals-pages.mjs`. Browser script: `assets/rentals.js`.
- `server/rentals-crm.mjs` is the only code that calls the CRM: bearer key, 3 s / 5 s timeouts, 60 s catalogue cache, 30 s availability cache, quotes and requests never cached, one retry on CRM errors (same Idempotency-Key for creates).
- Last good catalogue copy (max 24 h) in `LEADS_DIR/rentals-last-good.json`. During an outage pages render from it with prices hidden ("Call or request a quote").
- If a quote request can't reach the CRM after the retry, the website emails it to `LEAD_TO` (hello@) marked "CRM unreachable". That is the only rental email the website ever sends.
- Browser routes: `GET /api/rentals/products`, `GET /api/rentals/products/{slug}/availability`, `POST /api/rentals/quote` (30 per minute per IP), `POST /api/rentals/requests` (6 per minute, 40 per day per IP), `POST /api/rentals/revalidate` (signed by the CRM). Holds, agreements, uploads and reservations answer `403 booking_disabled` until Phase 2.
- GA4 events (not Google Ads conversions): `rental_view_list`, `rental_view_item`, `rental_check_availability`, `rental_calculator_use`, `rental_quote_request`, `rental_waitlist_join`. Agree names with Sump before any become conversions.

## Development mock
- With `ODP_CRM_API_URL` unset (locally), `server/rentals-mock.mjs` answers with the doc's shapes and pricing rules, seeded from `server/rentals-seed.json` (development only).
- On Railway the mock is refused: without `ODP_CRM_API_URL`, rentals pages say "briefly unavailable" and never show mock data (`/api/health` shows `rentals.mode: not_configured`).
- Placeholder illustrations in `public/img/rentals/` are for the mock only; real photos come from the CRM.

## Content for the CRM
`content/rentals/crm-import.json`: names, short specs, descriptions, specs (with `verified` flags), applications, FAQs, requirements text, related products and SEO title/description for the six products, in the `GET /rentals/products/{slug}` shape. Hand it to the CRM chat to import.

## Go-live checklist (Railway variables on OttawaDeckPro)
- `ODP_CRM_API_URL`: CRM API base, e.g. `https://<crm host>/api/public/v1`
- `ODP_CRM_API_KEY`: issued by the CRM (never in chat, the repo or logs)
- `ODP_CRM_REVALIDATE_SECRET`: shared with the CRM for signed cache refresh (optional)
- `RENTALS_PUBLIC_URL`: `https://www.ottawadeckpro.ca` (Phase 2, Stripe return links)
- Check `/api/health?check=1` shows `rentals.mode: crm` and `ok: true` after the first page view.

## Tests
`node tests/rentals/rentals.test.mjs` (after a production build): the doc's worked checks against the mock, then the real server against a fake CRM over HTTP (rendering, SEO tags, signed refresh, rate limits, outage fallback, backup email, production guard).


## Phase 2: online booking (test site only until the owner says push)

- Reserve shows only when the CRM returns bookingMode reserve or approval (today only the Bobcat). It holds the quote on screen with POST /rentals/holds; the dialog counts down from expiresAt and releases the hold (DELETE, or a sendBeacon to /api/rentals/holds/{id}/release when the tab closes) if the visitor backs out.
- Details step: delivery or pickup, address, window, instructions, the product's requirements (appliesTo all, customer_pickup, customer_return, delivery), waiver level or a certificate upload (multipart passed straight to the CRM, never stored), optional cleaning. Every change re-quotes with the held dates and quantity.
- Agreement step: GET /rentals/agreements/{slug} (html cleaned to headings, lists and tables). Draft status shows "Draft agreement, not binding" and "Test booking, no real charge". Drawn signature = PNG data URL; typed = the text plus a PNG of it.
- POST /rentals/reservations adds quoteToken (latest quote), returnBaseUrl (the request's own origin: www, bare domain or the test site; anything else falls back to www), X-Forwarded-For, X-ODP-User-Agent and the browser's Idempotency-Key. awaiting_payment redirects to payment.checkoutUrl; awaiting_approval shows the one-business-day message.
- /rentals/booking/confirmed polls GET /rentals/reservations/{ref}?token= every 2 s for 30 s and shows Confirmed only on status confirmed. /rentals/booking/cancelled is plain. Both noindex.
- GA4 (no conversions): rental_checkout_start, rental_agreement_signed, rental_reservation_confirmed (value = rental subtotal, CAD, once per reference).
- Tests: node tests/rentals/rentals.test.mjs (mock now implements holds, agreement, uploads, reservations and status).
