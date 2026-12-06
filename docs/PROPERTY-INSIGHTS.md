# Property Insights: technical and marketing handbook

Branch: `feature/property-insights` (local only: not pushed, not merged, not deployed). Page: `/property-insights`. Aliases: `/deck-age`, `/property-history` (301), `/d` (302 postcard link).

## Journey

1. Visitor enters an address and confirms they own, live at or are authorized to research it. The page says up front that a first name and email unlock the full report.
2. `/api/property/lookup` returns a **teaser only**: how many permits were found and which general kinds (decks, pools, additions...). No years, no deck age, no history. The gate is enforced on the server.
3. First name + email (`/api/property/unlock`) reveal the full interactive report and email a copy with a private 30-day link. Marketing consent is a separate, unticked box.
4. Full report: deck intelligence card, timeline, backyard ideas, Download PDF, Print, private sharing (family, spouse, realtor, contractor), public tool sharing (Facebook, Messenger, WhatsApp, email, copy link, native share).
5. Condition check (transparent rules on the page), the site's existing calculator, updated-report email, and "Add my results" into the existing estimate form (only on click; one lead, same Jobber flow).
6. No match: honest message, coverage, manual deck age, condition check, calculator, planning report, estimate.

## Files

Created: `src/property-insights.tsx` (page + reusable `PropertyInsightsPromo`: band, card, inline, homepage lookup), `assets/property-insights.js`, `server/property.mjs`, `server/data/property-insights.json.gz`, `tools/property-insights/ingest.py`, `tools/property-insights/make_assets.py`, `tests/property-insights/*` (synthetic fixture, 39 API tests, demo builder), `public/img/property-insights-how-old-is-your-deck-ottawa.jpg` (social preview), `public/img/property-insights-qr-ottawa-deck-pro.png`, `data/property-insights/{REPORT.md,manifest.json,aggregates.json}`, this file.

Modified: `server/api.mjs` (one routing line + health status), `Dockerfile` (copies property.mjs, pricing.json, database), `Caddyfile` (`/d` rule), `content/collections/redirects.json` (2 aliases), `src/build.tsx` (route, script copy, cache-bust, preview demo), `src/site.ts` (Residential menu item), `src/ui.tsx` (footer link), `src/pages.tsx` (homepage lookup band, deck family pages), `src/service.tsx` (/decks), `src/seopages.tsx` (calculator line), `src/blog.tsx` (deck-related posts), `styles/input.css` (pi-* styles), `.gitignore`, `content/sitemap-lastmod.json`.

Not modified: `assets/site.js` (tracking, generate_lead, attribution, calculator, forms), `server/jobber.mjs`, `/api/lead`, `/api/subscribe`, `/quote`, GTM/GA4/Google Ads config, `/sign`.

## Database

Python ingests every City workbook (any year, any column spelling, header row found automatically), the owner supplements and the Gatineau/Cantley `.numbers` workbook. Output is a gzipped JSON loaded into memory by the API (about 3.5 MB on disk, about 230 MB RAM; check the Railway plan memory). It lives in `/app/data`, outside the folder Caddy serves; tested 404 over HTTP. Add a year: drop the file in `data/property-insights/raw/`, run `python3 -I tools/property-insights/ingest.py` (needs pandas, openpyxl, xlrd, and numbers-parser for .numbers), commit the new `.json.gz`.

No new npm dependencies. Python tools only run locally.

## Environment variables (Railway, when approved)

| Variable | Default | Purpose |
|---|---|---|
| `PI_REPORT_EMAIL` | `off` | `live` sends report emails through Brevo. `off` still unlocks on screen but sends nothing. `outbox` is for local testing. |
| `PI_BREVO_LIST_ID` | none | List for opted-in contacts only. Create "ODP Property Insights" first. |
| `PI_SECRET` | derived from BREVO_API_KEY | Signs lookup, unlock and private-link tokens. Set a long random value. |
| `PI_LINK_EPOCH` | `1` | Change it to revoke every private report link at once. |
| `PI_DB` | `/app/data/...` | Database path override. |

GA4 Property Insights events stay off until `window.ODP_PI_ANALYTICS = true` is added (after Sump approves).

## Security

Exact single-address match only (no autocomplete, no listing, no partial results). Signed page token (min 1.2 s old, bound to visitor IP, few uses), honeypot, per-IP limits (15 lookups / 10 min, 60 / day, 12 distinct addresses / day, 8 unlocks / hour, 4 report emails / hour), global 1,500 lookups / hour circuit breaker. Unlock codes are bound to the visitor, expire in 60 min and cannot be forged. Private links: HMAC-signed, 30 days, revocable via `PI_LINK_EPOCH`; the `r=` value is removed from the address bar on open. Logs never contain addresses or emails. No personal data in any URL, referral link or social preview. Photos go through the existing estimate form (no new upload store).

## Analytics (prepared, off)

`property_insights_view`, `property_referral_visit`, `property_lookup_started`, `property_lookup_completed` (match type, count bucket, deck yes/no, region), `property_lookup_no_match`, `property_report_unlocked`, `property_report_requested`, `property_marketing_opt_in`, `property_pdf_download`, `property_report_print`, `property_report_view`, `property_report_shared` (recipient type), `property_tool_share` (channel), `deck_condition_assessment_started/completed`, `property_calculator_started/completed`, `property_estimate_clicked`. Engagement only: never import into Google Ads. Genuine leads stay `generate_lead` from the existing form. Note for Sump: the embedded calculator is the site's own, so its existing `deck_calculator_*` and `calculator_quote` events fire on this page exactly as on /decks.

Referral: each visitor's browser makes a random id; shared links carry `?ref=<id>&utm_source=share&utm_medium=<channel>&utm_campaign=property_insights_referral`. Arrivals with `ref` are flagged in events and as `PI_REFERRED` in Brevo (opted-in only).

## Brevo (prepared, nothing created)

List: **ODP Property Insights** (create, then set `PI_BREVO_LIST_ID`). Only contacts who tick the consent box are added. Attributes to create first: `PI_PHONE`, `PI_REPORT_REQUESTED` (date), `PI_CONSENT` (bool), `PI_CONSENT_AT`, `PI_CONSENT_VERSION` (`pi-consent-2026-12-06`), `PI_CONSENT_SOURCE`, `PI_ACQ_SOURCE`, `PI_INTEREST`, `PI_CONDITION` (maintenance, repairs, resurfacing, replacement, new_build), `PI_TIMEFRAME`, `PI_CALC_DONE`, `PI_REFERRED`, `PI_REGION` (ON, QC). No street address or permit details in Brevo.

Segments: deck owners / no deck (`PI_CONDITION` = new_build), maintenance, repairs, resurfacing, replacement, calculator users, referred, Gatineau/Cantley. Later, from updated reports: composite or PVC interest, poolside, covered decks, 2027 vs later planners, report downloaders, estimate requesters (match on email from the lead export).

Nurture (opted-in only, about weekly, stop on unsubscribe or estimate request): 1. Report recap + deck care basics. 2. Maintain, resurface or replace (condition-specific version per segment). 3. Composite vs PVC. 4. Real before and after transformations. 5. How design and construction work (2D, 3D, permits, crew). 6. Planning a 2027 build (winter price lock while it runs). 7. Complimentary estimate invitation. Transactional report emails stay separate from all campaigns.

## Campaign hooks and entry points

Hooks: How old is your deck? · Don’t know when your deck was built? · Discover your home’s recorded improvement history. · What did the previous owners build? · Should you repair or replace your deck? · What would replacing your deck cost today? · Discover your backyard’s potential. · Recently purchased a home in Ottawa?

Channel links (all land on the same page): postcards `/d`; door hangers `/property-insights?utm_source=door_hanger&utm_medium=offline&utm_campaign=property_insights_2027`; Facebook, Instagram, TikTok, YouTube Shorts `utm_source=<network>&utm_medium=social`; Google Business Profile `utm_source=gbp&utm_medium=organic`; realtor and home inspector partners `utm_source=partner&utm_medium=referral&utm_content=<partner>`; email signatures `utm_source=email_signature&utm_medium=email`; vehicles and shows: QR to `/d?v=truck` or `/d?v=show`. `/sign` is untouched. Social preview image: `public/img/property-insights-how-old-is-your-deck-ottawa.jpg`.

## Content registry (not written, not published)

How to find out how old your deck is · How to check Ottawa building permit history · How long decks last in Ottawa · When to replace a pressure-treated deck · Signs your deck needs repairs · Signs your deck may need replacing · Deck resurfacing vs replacement · What to know about a deck when buying a home · How Ottawa winters affect decks · How much replacing an older deck costs · How to discover your property’s renovation history · Modernizing an existing backyard · Upgrading a poolside deck · Planning a backyard renovation · Composite vs PVC decking · Ottawa residential building permits explained. Every one links to Property Insights through `PropertyInsightsPromo`. Deck-related blog posts already get the promo automatically.

Original research (aggregate only, `data/property-insights/aggregates.json`): deck permits by year and by former municipality, pool and addition trends, Ottawa vs Gatineau. Publish counts by broad area only, never addresses.

## Before production

1. City of Ottawa licence: Open Data Licence 2.0, commercial use allowed, attribution shown on the page and in reports. Confirm the building permit dataset is published under it. Gatineau and Cantley lists: confirm their reuse terms (no open licence verified).
2. Brevo list + attributes, `PI_SECRET`, then `PI_REPORT_EMAIL=live`.
3. Sump reviews the events and the calculator note above.
4. Merge, deploy, resubmit the sitemap.
