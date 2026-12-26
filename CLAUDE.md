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
- Caddyfile: clean URLs, no trailing slash, bare domain → www, real 404 page. All 301s live in content/collections/redirects.json (batch 1, Dec 1 2026: 64 merged town pages + old Wix URLs): the build skips those pages, rewrites internal links to the final URL, and writes redirects.caddy (imported by the Caddyfile, copied by the Dockerfile). Query strings are kept. Never add a redirect to a page that redirects. sitemap lastmod comes from content/sitemap-lastmod.json (commit it after a production build). Pages no-cache; assets versioned (?v=hash) and cached 1 year.
- DNS is on Cloudflare (GoDaddy is only the registrar). Email is Google Workspace: never touch MX/SPF/DKIM/DMARC/Brevo records.

## Forms (server/api.mjs, Brevo)
- /api/lead: lead email to hello@ottawadeckpro.ca (photos attached) + branded client confirmation (team photo, "within 24 hours", 3D vs built).
- /api/subscribe: $2,500 offer list (was $5,000 until Dec 2026) (Brevo list ID 5, "Website Offer Signups", since Dec 1 2026) + welcome email with offer conditions + notice to owner.
- Homepage flow (Nov 21): hero, trust bar, divisions+services, work (grid, before/after, reels), how it works (3D vs built + 4 steps), crew, reviews (top 10 + /reviews page), FAQ top 5, service area map, wizard + estimate. Review count comes from content/collections/settings.json googleRating (89 as of Dec 18 2026). Never hardcode it.
- Service pages /decks /railings /staining /fences: src/service.tsx (premium template, all Wix text kept). Deck cost calculator on /decks reads content/collections/pricing.json (owner-confirmed ranges; production build refuses unconfirmed prices). Deck packages removed from the site (owner, Nov 21).
- ODP CRM leads (server/crm-leads.mjs, Dec 2026, replaced Jobber): after the lead email and customer confirmation, every /api/lead and Property Insights estimate is POSTed to {ODP_CRM_URL}/api/public/v1/leads (Bearer ODP_CRM_API_KEY, the same key as the rentals API) with external_id = the lead backup id (repeats are safe). Property Insights leads use service "Property Insights" with the report notes in message. Failure = "Not saved in the CRM" email to the office; the lead itself is never affected. Health shows crm status. Jobber is gone.
- Consultation model (owner, Nov 29 2026): COMPLIMENTARY. Preliminary pricing, the first project discussion and the professional on-site design consultation (measurements, detailed estimate, 2D layout, 3D renderings) are all complimentary; the on-site visit is arranged after an initial project and budget discussion. Never show a consultation fee, HST note or construction credit anywhere (site, popup, emails, FAQ, blog). The paid $99/$200 model was retired; it is in git history. Shared pieces: content/collections/consultation.json (appliesTo, deliverables, lead sources), src/consult.tsx (JourneySteps, ConsultOffer = "The Ottawa Deck Pro experience", ConsultOfferCompact for SEO pages), calculator src/calculator.tsx (pricing.json only), FAQ ids in src/faqs.tsx CONSULT_FAQ, Wix /faq corrections in src/copy.ts. Stephanie qualifies residential leads by phone; never make customers feel screened.
- Rentals (live Dec 25 2026, see docs/RENTALS.md): /rentals pages are rendered by server/rentals.mjs from the ODP CRM (ODP_CRM_API_URL + ODP_CRM_API_KEY). The CRM decides every price and booking; the CRM's booking switch (booking.open) hides Reserve and checkout when closed. The CRM sends all rental emails; rentals never go to the deck forms, Brevo lists or the lead CRM call.
- Careers (/careers, src/careers.tsx, Dec 2026): roles Sales / Estimating, Deck Carpenter (framing, finishing or both; crew lead question), Labourer / Helper, Content Creator; each role shows only its own questions (data-cr-show); no pay shown. /api/careers emails CAREERS_TO (default charbel@ottawadeckpro.ca) with the resume and photos, plus a short note to the applicant. Never a CRM lead, Brevo list or ad conversion. Applications kept 12 months. Linked from the footer and the crew section.
- /api/unsubscribe: signed one-click link in the welcome email (and List-Unsubscribe header). Blacklists the contact in Brevo and removes it from the list.
- Railway variables: BREVO_API_KEY, BREVO_LIST_ID. Brevo IP blocking for API keys must stay OFF (Railway IPs rotate).
- Health: /api/health?check=1

## Rules from the owner
- No em dashes in any copy. Short, direct writing.
- Never invent reviews, stats or facts. Only real ones.
- Workmanship warranty is 5 years (owner, Dec 1 2026; was 2 years). Manufacturer warranties are separate.
- No duplicate photos on the homepage. SEO file names for images (city + material + service).
- $2,500 offer condition ($40k+ signed projects, one per household) stays visible as small print, not hidden.
- Ask before changing DNS or anything that affects the live site.

- Occasion bar: content/collections/occasions.json (MM-DD ranges, theme, message, CTA); rendered by assets/site.js above the header. Preview any occasion with ?occasion=<id>.
- Blog: content/posts/*.md rendered by src/blog.tsx (status draft = preview only + noindex; published = live + sitemap). Daily 7 AM draft task follows docs/BLOG-GUIDE.md; owner approves each post before it goes live.

See DEV-HANDOFF.md for the go-live checklist and README.md for file layout.
