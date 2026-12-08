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

Python ingests every City workbook (any year, any column spelling, header row found automatically, the combined Street Address layout from September 2024), the Gatineau/Cantley `.numbers` workbook only with `--include-quebec` (off for the Ottawa-only launch) and, only for months no City file covers, the owner supplements (currently superseded). Output is a gzipped JSON loaded into memory by the API (about 4.4 MB on disk, about 320 MB RAM; check the Railway plan memory). It lives in `/app/data`, outside the folder Caddy serves; tested 404 over HTTP. Add a year: drop the file in `data/property-insights/raw/`, run `python3 -I tools/property-insights/ingest.py` (needs pandas, openpyxl, xlrd, and numbers-parser for .numbers), commit the new `.json.gz`.

No new npm dependencies. Python tools only run locally.

## Environment variables (Railway, when approved)

| Variable | Default | Purpose |
|---|---|---|
| `PI_REPORT_EMAIL` | `off` | `live` sends report emails through Brevo. `off` still unlocks on screen but sends nothing. `outbox` is for local testing. |
| `PI_BREVO_LIST_ID` | none | Express consent list (ticked the box or used the opt-in link). Create "ODP Property Insights" first. |
| `PI_IMPLIED_LIST_ID` | none | CASL 6-month implied consent list. Every report request joins it unless blocklisted; cleaned daily. Must differ from `PI_BREVO_LIST_ID`. |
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

Property Insights does not build or send any marketing sequence. One master homeowner nurture in Brevo (24 emails over 12 months) handles every consenting homeowner from any source. This tool only tags contacts:

- **Opted in, new to Brevo:** contact created and added to `PI_BREVO_LIST_ID` (the master nurture's entry list) with `FIRSTNAME` and the attributes below.
- **Opted in, already in Brevo:** attributes updated, `PI_LAST_SOURCE = property_insights` and `PI_LAST_SOURCE_AT` set, original `PI_ACQ_SOURCE` kept, empty values never overwrite stored ones. Added to `PI_BREVO_LIST_ID` only if not already on it; adding to a list they are on does nothing. Never removed from any list. Unsubscribe and blocklist status are never changed: a blocklisted contact, or one unsubscribed from that list, gets attributes only and no list add. The Brevo automation allows entry once per contact, so nothing restarts.
- **Not opted in:** no Brevo contact call at all. They get the transactional report email only.

Attributes to create in Brevo first: `PI_ACQ_SOURCE` (text, `property_insights`), `PI_CONSENT` (boolean), `PI_CONSENT_AT` (date, Toronto calendar day), `PI_CONSENT_VERSION` (text, now `pi-consent-2026-12-06-v2`; `pi-optin-link-2026-12-06` for the opt-in link), `PI_CONDITION` (maintenance, repairs, resurfacing, replacement, new_build; filled when an updated report is sent after the condition check), `PI_TIMEFRAME` (Spring 2027, Summer 2027, Fall 2027, Later, Just planning; optional field on the unlock and report forms), `PI_REGION` (ON or QC), `PI_REFERRED` (boolean), `PI_LAST_SOURCE` (text), `PI_LAST_SOURCE_AT` (date and time). New contacts also get `PI_LAST_SOURCE` and `PI_LAST_SOURCE_AT`. `PI_IMPLIED_AT` (date) and `PI_OPTIN_TOKEN` (text) for the 6-month list: **create both before the first deploy with `PI_IMPLIED_LIST_ID` set.** No street address, phone or permit details go to Brevo.

The transactional report email (subject "Your Ottawa Deck Pro Property Report Is Ready", report copy plus the private 30-day link) stays separate from marketing and goes to everyone who unlocks, with or without consent.

## Campaign hooks and entry points

Hooks: How old is your deck? · Don’t know when your deck was built? · Discover your home’s recorded improvement history. · What did the previous owners build? · Should you repair or replace your deck? · What would replacing your deck cost today? · Discover your backyard’s potential. · Recently purchased a home in Ottawa?

Channel links (all land on the same page): postcards `/d`; door hangers `/property-insights?utm_source=door_hanger&utm_medium=offline&utm_campaign=property_insights_2027`; Facebook, Instagram, TikTok, YouTube Shorts `utm_source=<network>&utm_medium=social`; Google Business Profile `utm_source=gbp&utm_medium=organic`; realtor and home inspector partners `utm_source=partner&utm_medium=referral&utm_content=<partner>`; email signatures `utm_source=email_signature&utm_medium=email`; vehicles and shows: QR to `/d?v=truck` or `/d?v=show`. `/sign` is untouched. Social preview image: `public/img/property-insights-how-old-is-your-deck-ottawa.jpg`.

## Content registry (not written, not published)

Dropped (owner, Dec 6 2026): "How to find out how old your deck is" and "How to check Ottawa building permit history". /property-insights owns both searches; blog posts link to it instead. Shared registry: seo/registry/master-registry.csv.

How long decks last in Ottawa · When to replace a pressure-treated deck · Signs your deck needs repairs · Signs your deck may need replacing · Deck resurfacing vs replacement · What to know about a deck when buying a home · How Ottawa winters affect decks · How much replacing an older deck costs · How to discover your property’s renovation history · Modernizing an existing backyard · Upgrading a poolside deck · Planning a backyard renovation · Composite vs PVC decking · Ottawa residential building permits explained. Every one links to Property Insights through `PropertyInsightsPromo`. Deck-related blog posts already get the promo automatically.

Original research (aggregate only, `data/property-insights/aggregates.json`): deck permits by year and by former municipality, pool and addition trends, Ottawa only. Publish counts by broad area only, never addresses.

## Before production

1. City of Ottawa licence: Open Data Licence 2.0, commercial use allowed, attribution shown on the page and in reports. Confirm the building permit dataset is published under it. Gatineau and Cantley lists: confirm their reuse terms (no open licence verified).
2. Brevo list + attributes, `PI_SECRET`, then `PI_REPORT_EMAIL=live`.
3. Sump reviews the events and the calculator note above.
4. Merge, deploy, resubmit the sitemap.

## Planning toolkit (Dec 6, 2026)

`assets/property-insights-plan.js`, all in the browser, no external services:
- **Deck details from permits:** recorded square footage shown only on deck-only permits (40 to 1,500 sq ft, no other work on the permit), plus level (ground, upper, multi, rooftop), covered and yard, only from explicit words. 5,595 deck permits have at least one detail; 3,281 have a recorded area. No dimensions are written in any description, so none are shown.
- **Sun and orientation:** solar positions for Ottawa on the equinoxes and solstices (sunrise, sunset, direction, daylight, noon sun height). Optional backyard direction (8 points, saved in the browser) gives the hours of sun on the yard side of the house, morning vs afternoon, a compass with summer and winter sun paths, and shade, seating and material advice. Geometry only, clearly labelled: no trees, buildings or rooflines.
- **Lifespan and maintenance:** typical ranges per material, care, seasonal calendar, warning signs, repair vs resurface vs replace. Never a remaining-life prediction or safety certification.
- **10 and 20 year cost of ownership:** build cost from pricing.json midpoints; staining, cleaning, repairs and an optional re-deck from `content/collections/ownership.json`. Every assumption is editable on the page and the result is labelled illustrative.
- **Neighbourhood insights:** per former municipality, only for areas with 1,000+ properties and 30+ deck permits; years with fewer than 5 permits are hidden. Totals only.
- **Recommendations:** composite or PVC, resurfacing, multi-level, railings, lighting, privacy screens, covered living, poolside, outdoor kitchen, sauna and cold plunge, ranked by transparent rules from the report, condition check and sun answers, with real project photos.
- **Checklist:** 9 steps with links (City of Ottawa deck permits page, Ontario One Call, our permit guide), ticks saved in the browser.
- Everything is also in the printable PDF report.

**Owner to confirm before production:** `content/collections/ownership.json` (lifespan ranges for wood are drafts with no warranty basis; sealing cost, frequency, cleaning and repair allowances are drafts). The production build refuses to run until `confirmed: true`.

## Future enhancements (need data, paid services or bigger changes)

- Property-specific sun and shade (lot orientation, trees, neighbouring buildings): needs geocoding plus lot/building footprints or LiDAR.
- Automatic backyard direction from the address: needs geocoding and parcel data.
- True one-click PDF file and a PDF attached to the email: needs a PDF library on the server.
- Saved reports (re-open without the link, account-free history): needs a small database.
- Address autocomplete that never exposes the permit database: needs a paid address service.
- Launch is Ottawa only (July 2011 to October 2026; January to June 2011 is not published by the City). Gatineau and Cantley: re-run the ingest with `--include-quebec` once the missing years are available and the Quebec permit rules for the checklist are confirmed from municipal sources.

## Production readiness checklist (Dec 6, 2026)

Nothing below is done yet. Each step waits for the owner's go-ahead. Setting Railway variables redeploys production.

1. **Railway variables** (set only after the deploy is approved):
   - `PI_BREVO_LIST_ID=17` (Brevo list "ODP Property Insights")
   - `PI_IMPLIED_LIST_ID=18` (Brevo list "ODP Property Insights - 6 month implied"). Needs the Brevo attributes `PI_IMPLIED_AT` (date) and `PI_OPTIN_TOKEN` (text) first.
   - `PI_REPORT_EMAIL=live`
   - `PI_SECRET`: a long random value generated and set only in Railway, never printed or committed
   - `PI_FROM_EMAIL=hello@ottawadeckpro.ca`, `PI_FROM_NAME=Ottawa Deck Pro`, `PI_REPLY_TO=hello@ottawadeckpro.ca` (these are also the code defaults)
   - Optional: `PI_LINK_EPOCH` (change it to revoke every private report link at once)
   - `PI_NOTIFY_EMAIL=hello@ottawadeckpro.ca`: internal lead alert recipients, comma-separated. Every unlock and every "email my report" request sends an alert (tag `property-insights-lead-alert`, reply-to the homeowner), with or without marketing consent. No alert when unset.
   - `PI_GOOGLE_MAPS_KEY`: Google Maps Platform browser key for address autocomplete (see "Address autocomplete" below). Optional: without it the address field is plain text.
   - `PI_ARCGIS_KEY`: ArcGIS Location Platform API key for the aerial view on the PDF cover (see "PDF cover image" below). Optional: without it the cover shows a branded graphic.
2. **Ownership assumptions:** approved by the owner on Dec 6, 2026 (`confirmed: true`).
3. **Owner confirms no photo in `server/report-assets/` or the recommendation cards is from the 95 Bradford Street project.**
4. **Brevo** (no changes needed): sender hello@ottawadeckpro.ca is active; domain ottawadeckpro.ca is authenticated (DKIM + DMARC via Cloudflare). Optional: rename the sender display name from "Ottawa deck pro" to "Ottawa Deck Pro" (the API already sends the correct name). PI attributes, including PI_LAST_SOURCE and PI_LAST_SOURCE_AT, exist on list 17.
5. **Sump** reviews: Property Insights fires no generate_lead or Google Ads conversion (verified in QA); `window.ODP_PI_ANALYTICS` stays off.
6. **Privacy policy:** approved. In the merge commit set `effective` in `content/collections/privacy.json` to the go-live date (YYYY-MM-DD); the production build refuses to run without it. The page and its footer link go live with the merge.
7. **Merge** `feature/property-insights` into `main` (Railway auto-deploys), then check `/api/health?check=1` shows the property database loaded, run one real lookup, unlock and PDF download, and resubmit the sitemap in Search Console.
8. **Memory**: the API runs with `--max-old-space-size=320`. Expect about 170 MB at rest and about 310 MB under heavy PDF use (measured). No plan change needed.

## PDF cover image

The cover shows the homeowner's own address from above, generated when the PDF is requested and never stored. Provider: **Esri ArcGIS Location Platform** (server/map.mjs): geocoding with `forStorage=false` plus World Imagery tiles at zoom 19.

- **Why Esri:** Esri's static map terms explicitly allow static maps in printed or digital reports for customers, with attribution. Google Maps Platform terms restrict storing or caching content, and a downloaded PDF is a stored copy; Street View has the same issue. Mapbox allows print with its logo and attribution, but its terms are less explicit for customer reports.
- **Attribution (printed under the image and in Sources):** "Aerial imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community. Powered by Esri."
- **Cost:** free tier of 20,000 geocodes (not stored) and 2,000,000 basemap tiles a month. One PDF uses 1 geocode and about 12 tiles, so roughly 20,000 PDFs a month stay free. After that: $0.50 per 1,000 geocodes and $0.15 per 1,000 tiles.
- **Setup:** create a free ArcGIS Location Platform account, create an API key with the Geocoding and Basemaps privileges, keep pay-as-you-go off (requests stop at the free tier instead of billing), and set `PI_ARCGIS_KEY` in Railway.
- **Privacy:** only the street address is sent to Esri ("123 Main St, Ottawa, ON"), never a name or email. Consider one line in the privacy policy saying addresses are sent to a mapping provider to create the report image (owner to approve the wording).
- **Safeguards:** only a confident rooftop or parcel match on the same civic number in the Ottawa area is used; anything else, a timeout (4 s) or a missing key falls back to the branded graphic. Never a stock or project photo.

## Address autocomplete

Google Places API (New) suggestions on the tool's address field and the homepage lookup (assets/pi-places.js). Suggestions come only from Google, never from the permit database; the lookup is unchanged (same exact-match API, same rate limits, the homeowner still confirms and submits). Choosing a suggestion fills street, unit and postal code from Google's address; our matcher handles Crescent/Cres, Street/St, directions, units (19-260, #19, Unit 19) and French names (Chemin de la Crevasse = CREVASSE CHEMIN DE LANE).

- **Limits:** Canada only, City of Ottawa bounding box, street addresses only; Quebec suggestions are dropped.
- **Cost control:** Google's script loads only when someone focuses an address field; one session per search, ended by one Place Details (Essentials) call; 280 ms debounce; nothing sent until a number and 4+ characters are typed; at most 12 suggestion requests per session.
- **Pricing (USD):** Autocomplete Requests: 10,000 free a month, then $2.83 per 1,000. Place Details Essentials: 10,000 free, then $5.00 per 1,000. About 4 suggestion requests and 1 details call per search: free up to about 2,500 searches a month; about $28 at 5,000; about $85 at 10,000 (less if Google counts the requests as session usage).
- **Setup (Google Cloud):** create a project with billing, enable "Maps JavaScript API" and "Places API (New)", create an API key restricted to HTTP referrers `https://www.ottawadeckpro.ca/*` and `https://ottawadeckpro-production.up.railway.app/*` and to those two APIs. Set quota caps (for example 1,000 autocomplete requests and 300 Place Details a day) and a budget alert. Then set `PI_GOOGLE_MAPS_KEY` in Railway.
- **Required by Google:** the "powered by Google" logo is shown under the suggestions. Google's Places policies also require a public privacy policy and terms that reference Google's: add one line to the privacy policy that address suggestions are provided by Google Maps and subject to Google's Privacy Policy and Terms (owner to approve the wording; the privacy page is Wix text).
- **Privacy:** what the homeowner types in the address field is sent to Google for suggestions; no name or email.

## Book my free estimate

- Buttons: report page (under the results and in place of the bottom CTA), PDF (cover line plus last-page panel with a personal QR code), homeowner report email. All open the form at `/property-insights#book`.
- Pre-fill: the unlock creates an encrypted estimate token (AES-256-GCM, 30 days, `?e=`). It holds no readable personal info, and the page removes it from the address bar on open. `/api/property/estimate-start` returns first name, email and address. In the PDF the token is used only for the same property.
- Form asks only for phone (required), what they want (new, replace, repair or refresh, railing, other), timeframe, and an optional note or photos.
- Submit (`/api/property/estimate`) runs the same `lead()` pipeline as the site estimate form: lead backup and customer confirmation. The normal lead email is replaced by the single ESTIMATE REQUEST alert (it carries the photos). If the alert can't be sent, the request fails like the site form does, and the backup records it. Lead source "Property Insights".
- Jobber (client-only): finds an existing client by email, then by phone; otherwise creates one. The request details (wants, deck record, condition, timeframe, note, private report link) are added as a client note. No Jobber request is created. Report downloads never touch Jobber. If the client can't be saved, the usual "Not saved in Jobber" email goes out; if only the note fails, it is logged and no email is sent (the ESTIMATE REQUEST alert has every detail).
- Alert: "ESTIMATE REQUEST: {name}, {address}" to `PI_NOTIFY_EMAIL` (falls back to `LEAD_TO` if unset), reply-to the homeowner, tag `property-insights-estimate-alert`.
- Brevo: `PI_LAST_SOURCE=property_insights_estimate` and `PI_LAST_SOURCE_AT` only when the contact exists, has `PI_CONSENT=true` and is not blocklisted. No list or status changes.
- Analytics: `generate_lead` with `form_name: property_insights` plus Meta `Lead`, same as the estimate form. No GA4 or Ads settings changed.
- **Jobber setup:** the existing app scopes (clients read and write) are enough. The requests scope is not used.

## 6-month email list (CASL implied consent)

- Every report request (unlock or "email my report") adds the contact to `PI_IMPLIED_LIST_ID` with `PI_IMPLIED_AT` (Toronto date) and `PI_OPTIN_TOKEN`. Not for blocklisted contacts or anyone unsubscribed from that list. Already on it: the original `PI_IMPLIED_AT` is kept.
- Ticking the consent box still adds them to `PI_BREVO_LIST_ID` with `PI_CONSENT_AT` (express consent).
- Daily cleanup after 3 a.m. Toronto: removes from `PI_IMPLIED_LIST_ID` everyone whose `PI_IMPLIED_AT` is more than 6 calendar months old and who is not on `PI_BREVO_LIST_ID`. Never touches `PI_BREVO_LIST_ID`, never unsubscribes or blocklists. Contacts without a date are left alone. Logs counts and Brevo ids (no emails). Last run shows in `/api/health` under `property.impliedCleanup`.
- "Keep getting deck tips" link for Brevo emails: `https://www.ottawadeckpro.ca/api/property/keep-tips?t={{ contact.PI_OPTIN_TOKEN }}`. Opening it shows one button; the tap adds the contact to `PI_BREVO_LIST_ID` (PI_CONSENT, PI_CONSENT_AT, version `pi-optin-link-2026-12-06`), removes them from the 6-month list and shows a thank-you page. A button rather than a one-click link so email security scanners that open links can't sign people up. Tokens are encrypted (no readable email) and valid about 13 months. Blocklisted contacts are not changed.

## Property Insights box on SEO pages

- Component `PiBox` (src/property-insights.tsx) on 83 pages: the 4 service pages (/decks, /railings, /staining, /fences), /backyard-makeover and the 22 topic pages (after the first main section), the 24 live area pages (halfway, before reviews) and every blog post (at the subheading nearest the middle). It replaces the old link-only Property Insights bands on those pages. Not on: home (own lookup), /property-insights, /contacts, /quote, /privacy-policy, /gallery, /reviews, /faq, /blog, /service-areas, /resources, /commercial-deck-construction, /wellness pages.
- Light: no Google script on load. assets/site.js loads assets/pi-places.js on the first tap into the field (then /api/property/places-config and Google). No layout shift (measured the same as before).
- Submit: the fine print ("Tapping the button confirms you own, live at, or are authorized to research this property") stands in for the confirm box, so /property-insights fills the address and starts the lookup on arrival. The page slug goes as `?pi_src=<slug>`, removed from the address bar on arrival and kept for the visit.
- Tracking: GA4 event `pi_start` with `page_name` (sent with transport beacon) on submit. Brevo `PI_LAST_SOURCE = property_insights:<slug>` (plain `property_insights` when started on the tool page). The "New Property Report" alert shows "Started from". generate_lead and Meta Lead are unchanged.

## SEO (owner-approved Dec 6 2026)

- Title "How Old Is My Deck? Free Ottawa Permit History | Ottawa Deck Pro", H1 "Discover your property's history and your deck's age", 139-character meta. The tool stays first; education sits below it.
- FAQ: 12 questions in `PI_FAQ` (src/property-insights.tsx), the single source for the visible FAQ and the FAQPage markup. The coverage years (July 2011 to October 2026) appear in the FAQ and the records block: update both when the permit data is refreshed.
- Caddy sends `X-Robots-Tag: noindex, nofollow` on /property-insights with ?r= or ?e=, and on every /api response.
- Images: `scripts/img-variants.py` makes `-800w.webp` copies of large photos; `Img` serves them to phones via srcset. Run it after adding photos (Pillow; not in the Docker build, so commit the output).
- /16x20-deck-cost-ottawa is a lookbook; /post/16x20-deck-cost-ottawa owns the cost search. Shared rules: seo/registry/SHARED-REGISTRY.md.

## Report limit per email (owner, Dec 8 2026)
- One email can unlock full reports for up to 3 different properties in any rolling 12 months. The same property never counts twice (re-opening, "updated report" and "email my report" for it are always allowed). The search and teaser stay open to everyone.
- Same person = same email after normalizing: lowercase, anything after "+" ignored, Gmail/Googlemail dots ignored. Email only (owner decision): the unlock form has no phone field.
- Applies to /api/property/unlock and /api/property/report (new property only). Blocked = 403 `{ code: 'cap' }`; the page shows the message with a "Copy link" button for ottawadeckpro.ca/property-insights.
- The first time an email hits the limit, one "Possible realtor or investor" alert goes to PI_NOTIFY_EMAIL (reply-to the person). Once per email per 12 months.
- Storage: LEADS_DIR/pi-caps.json on the Railway volume (PI_CAP_FILE overrides). Only HMAC fingerprints of the email and the property, no readable email or address. Entries older than 12 months are dropped. Without the file it runs in memory; any error allows the request (fail open).
- Optional Railway variables: PI_CAP_MAX (default 3; 0 turns the limit off), PI_CAP_ALLOW (comma-separated emails with no limit, e.g. partner realtors or the team). Neither is needed to go live.
