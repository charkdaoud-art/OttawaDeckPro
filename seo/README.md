# ODP SEO Pages & Organic Growth Engine

Permanent home of the SEO expansion project. Future sessions start here, not from chat history.

**Start of every session:** read `CLAUDE.md`, this file, `BRIEF.md` (the owner's full master brief, verbatim; it governs everything) and `STRATEGY.md`. Then `git pull origin main` before any work.

## Files
| File | What it is | How it is made |
|---|---|---|
| `registry/existing-pages.json` / `.csv` | Every indexable page on the live build: URL, title, meta, H1, canonical, sitemap, words, links in and out, calculator, form, FAQ, structured data | `python3 seo/scripts/inventory.py` after `npx tsx src/build.tsx` |
| `registry/opportunities.csv` | All proposed topics, deduplicated against existing pages and blog posts, scored and phased | `python3 seo/scripts/opportunities.py` (edit the topic lists in that script) |
| `registry/pages.json` | New pages once work starts: one record per page, lifecycle below | Edited per batch |
| `../src/seo-content.ts` | Content of every new SEO page and the /resources hub. `status: 'draft'` = preview only, noindex, never in the sitemap | Edited per batch |
| `../src/seopages.tsx` | The shared template (hero, short answer, sections, calculator preset, before/after, reviews, process, FAQ, related, form, sources) | Code |
| `registry/previews.json` | Private preview link per page | Updated per batch |
| `scripts/registry.ts` | Regenerates `registry/pages.json` from seo-content.ts | `npx tsx seo/scripts/registry.ts` |
| `TOP-100.md` | The first 100 opportunities, readable | Generated with the opportunities script |
| `BRIEF.md` | The owner's master SEO brief, verbatim. Highest authority after owner messages | Pasted by owner Nov 29 2026 |
| `STRATEGY.md` | Audit findings, architecture, templates, linking, images, roadmap, rules | Written; update when decisions change |

## Page lifecycle (`status` in pages.json)
`proposed` → `approved-topic` → `in-development` → `awaiting-review` → `approved` → `published`
Side states: `needs-verification`, `needs-improvement`, `consolidate`, `rejected`.
Publishing one batch never approves the next.

## Record fields (pages.json)
`id, cluster, template, url, production_url, preview_url, title, meta_description, h1, primary_keyword, secondary_keywords[], intent, audience, geo, commercial_relevance, priority, overlaps[], related_posts[], incoming_links[], outgoing_links[], images[{file, source: real-project|before-after|customer-render|ai-concept|licensed, alt, caption}], calculator {preset_length, preset_width, material} | null, form: residential|commercial|wellness, structured_data[], content_review, technical_qa, status, published_on, updated_on, gsc {impressions, clicks, position, indexed} | null`

## Hard rules (from the owner)
- Never push, deploy or publish without explicit approval, per batch.
- No invented reviews, projects, budgets, stats, certifications, staff credentials or competitor numbers.
- Consultation is complimentary: never mention a fee, HST note or construction credit.
- Prices only from `content/collections/pricing.json` (the calculator's source).
- AI images are labelled "Design inspiration" or "Concept visualization"; never shown as our work.
- No em dashes in copy. Short, direct writing.
- One URL per search intent. Improve an existing page before adding a near-duplicate.
- Wellness configurator: never touched.

## Nightly batch (scheduled task, 9 PM Toronto)
- Before drafting any page: `python3 seo/scripts/check_blog_overlap.py` must pass (exit 0). A topic that overlaps the Blogs chat (`registry/blog.json`) without an owner decision in `registry/decisions.json` is skipped and listed for the owner. See `registry/SHARED-REGISTRY.md`.
- Drafts live on the `seo-drafts` branch only (owner approved Nov 29 2026). Railway deploys only `main`, so this branch never goes live.
- When the owner says "push" in chat: merge `seo-drafts` into main, flip that batch to `status: 'published'`, add links to it from related live pages, pull, build, `python3 qa.py`, push main, confirm the Railway deploy, update the registry.
- Preview packaging: `python3 seo/scripts/pack_preview.py preview <out_dir> <links.json> <slug> ...` (links.json maps site paths to preview URLs). Screenshots for QA: `python3 seo/scripts/shot.py slug1,slug2` (run from the repo root after a preview build; writes /tmp/shots).
- Topics without real photos are skipped and listed in `seo/PHOTOS-NEEDED.md`; concept image briefs go in `seo/IMAGE-BRIEFS.md`.
