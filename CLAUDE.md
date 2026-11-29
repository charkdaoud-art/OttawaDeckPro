# Ottawa Deck Pro website: project context

Owner: Charbel (Ottawa Deck Pro). Live domain: www.ottawadeckpro.ca (www is canonical).

## What this is
Static React SSR + Tailwind rebuild of the old Wix site. Every Wix URL, title, meta, canonical and body text is preserved (content/meta.json + content/blocks.json). Do not change URLs, titles, metas, canonicals or page text without asking.

## Build and check
- `npm ci` then `npx tsx src/build.tsx` → dist/ (production). `--preview` → preview/.
- `python3 qa.py` → SEO check vs the old site. Expect 107/107 titles, metas, canonicals; 0 lost or broken links.

## Hosting
- Railway project, auto-deploys from `main` of charkdaoud-art/OttawaDeckPro. Temp URL: ottawadeckpro-production.up.railway.app
- Dockerfile: builds dist/, then Caddy serves it and proxies /api/* to server/api.mjs.
- Caddyfile: clean URLs, no trailing slash, 301s (/copy-of-pvc-deck-carp, /welness, /deck-packages → /decks), bare domain → www, real 404 page. Pages no-cache; assets versioned (?v=hash) and cached 1 year.
- DNS is on Cloudflare (GoDaddy is only the registrar). Email is Google Workspace: never touch MX/SPF/DKIM/DMARC/Brevo records.

## Forms (server/api.mjs, Brevo)
- /api/lead: lead email to hello@ottawadeckpro.ca (photos attached) + branded client confirmation (team photo, "within 24 hours", 3D vs built).
- /api/subscribe: $5,000 offer list (Brevo list ID 2) + welcome email with offer conditions + notice to owner.
- Homepage flow (Nov 21): hero, trust bar, divisions+services, work (grid, before/after, reels), how it works (3D vs built + 4 steps), crew, reviews (top 10 + /reviews page), FAQ top 5, service area map, wizard + estimate. Review count comes from content/collections/settings.json googleRating (87 as of Nov 25 2026; Google removed some). Never hardcode it.
- Service pages /decks /railings /staining /fences: src/service.tsx (premium template, all Wix text kept). Deck cost calculator on /decks reads content/collections/pricing.json (owner-confirmed ranges; production build refuses unconfirmed prices). Deck packages removed from the site (owner, Nov 21).
- Jobber (server/jobber.mjs): every /api/lead also creates a Jobber client (name, email, phone, address as billing street1, company). Skips if a client with the same email exists. Failure = "Not saved in Jobber" email to the owner; the lead itself is never affected. Setup: Jobber Developer Center app (callback https://www.ottawadeckpro.ca/api/jobber/callback, scopes read+write clients, refresh token rotation OFF), Railway vars JOBBER_CLIENT_ID, JOBBER_CLIENT_SECRET, then open /api/jobber/connect and save the shown JOBBER_REFRESH_TOKEN in Railway. Inactive until those vars exist. Health shows jobber status.
- 2027 consultation model (branch local/2027-consultation until approved): content/collections/consultation.json holds fee ($99, always shown "+ HST"), credit ($200), appliesTo (every residential service), lead sources. Shared calculator src/calculator.tsx (pricing.json only), offer src/consult.tsx, Wix text corrections src/copy.ts. FAQ text uses {fee} {feetax} {credit} {extra} {p:id} {area:N:id}. Owner decisions Nov 29 2026: $349 FAQ replaced, policy applies to all residential services, FAQ prices follow the calculator, any payment is HST on top. Still unset (never state): payment timing, cancellation, refunds, credit expiry, minimum contract.
- /api/unsubscribe: signed one-click link in the welcome email (and List-Unsubscribe header). Blacklists the contact in Brevo and removes it from the list.
- Railway variables: BREVO_API_KEY, BREVO_LIST_ID. Brevo IP blocking for API keys must stay OFF (Railway IPs rotate).
- Health: /api/health?check=1

## Rules from the owner
- No em dashes in any copy. Short, direct writing.
- Never invent reviews, stats or facts. Only real ones.
- No duplicate photos on the homepage. SEO file names for images (city + material + service).
- $5,000 offer condition ($40k+ signed projects) stays visible as small print, not hidden.
- Ask before changing DNS or anything that affects the live site.

- Occasion bar: content/collections/occasions.json (MM-DD ranges, theme, message, CTA); rendered by assets/site.js above the header. Preview any occasion with ?occasion=<id>.
- Blog: content/posts/*.md rendered by src/blog.tsx (status draft = preview only + noindex; published = live + sitemap). Daily 7 AM draft task follows docs/BLOG-GUIDE.md; owner approves each post before it goes live.

See DEV-HANDOFF.md for the go-live checklist and README.md for file layout.
