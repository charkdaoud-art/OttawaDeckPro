# Ottawa Deck Pro: SEO growth strategy

Audit date: Nov 29 2026, from the live build (commit d0d9276). Nothing in this file is published or approved. Search data is not connected yet, so every keyword below is our own classification, not a measured search volume or ranking.

## 1. Audit: what exists today

**126 indexable pages, all in the sitemap.** No duplicate titles, no duplicate meta descriptions, and every page has at least one contextual link pointing to it.

| Group | Pages | Notes |
|---|---|---|
| City pages (Wix SEO pages) | 89 | 20 deck builder, 20 composite, 19 PVC, 20 aluminum railing, 8 glass railing, 1 deck repair (Kanata), 1 backyard makeover (Kanata). Same layout: calculator, before/after, photos, reviews, FAQ, form |
| Blog posts | 22 | 15 written this year (consistent with calculator prices), 7 older Wix posts |
| Core pages | 15 | Home, /decks, /railings, /staining, /fences, /backyard-makeover, /commercial-deck-construction, /wellness, configurator, /gallery, /reviews, /faq, /contacts, /service-areas, /blog |

Full list with every field: `registry/existing-pages.csv`.

### Findings, most important first

1. **The city pages are mostly the same text.** Comparing only each page's own written copy (not the shared calculator, reviews and form), pages in the same family share 58% to 69% of their wording. The same city across families shares 52% to 60%. Google calls this pattern "doorway pages" and often ranks only one of them, or none. Adding unique local content to these 89 pages is worth as much as many new pages. The Wix text must stay, so the fix is new sections, not rewrites. Each change needs your approval.
2. **Three pages compete for "deck builder Ottawa".** The homepage, /decks and /deck-builder-ottawa all have "Ottawa Deck Builder(s)" titles. Search Console will show which one Google prefers. Then each gets a distinct job: homepage = brand, /decks = deck construction service, /deck-builder-ottawa = local. Title changes need your approval.
3. **Price conflicts in old Wix text, which needs your approval to edit.**
   - All 20 deck builder FAQs say "$40 to $90 per square foot". The calculator says $30 to $45 (pressure-treated) up to $85 to $120+ (PVC).
   - Old blog posts say "$15 to $25" and "$45" (composite vs wood), "$35 to $55" and "$45 to $75" (deck cost), "$35 to $45" (budget) and "$60" (benefits).
   - The 15 newer posts all match the calculator.
4. **Blog posts are poorly linked.** 14 of 22 posts have two or fewer contextual links pointing to them, and none has the calculator. The four size posts (12x20, 12x24, 14x20, 20x20) already own those size searches. Each should get a calculator preset to its size and a form, not a competing new page.
5. **Big gaps.** There are no pages for:
   - deck types (elevated, multi-level, walkout, wraparound)
   - most sizes
   - Ottawa-wide material pages
   - replacement, privacy, stairs or pool decks
   - covered or rooftop decks
   - projects or case studies
   - any planning hub

   Commercial is a single page of about 830 words, wellness is one page of about 1,000 words, and the gallery is the only projects page.
6. **Small technical issue.** The wellness configurator's canonical tag doesn't match its URL. Fixing it means touching the configurator file, so I'm leaving it for your decision.
7. **What's healthy:** structured data (Organization, LocalBusiness, BreadcrumbList, FAQPage), the sitemap, canonicals on all other pages, mobile layout and page speed.

## 2. Honest page count

After removing everything an existing page or post already answers, merging synonyms and merging sizes with the same intent, the database holds **312 genuinely distinct new pages plus 10 improvements to existing pages** (`registry/opportunities.csv`). Together with the current 126 pages, that's about **440**, not 500.

The rest can come from three places, as you verify things:
- the 5 case studies and more project spotlights, once you send details
- new verified service areas
- brands you confirm you install

Padding to 500 now would mean near-duplicate pages, which would hurt the 89 city pages. **101 of the 312 need a fact from you before they can be built**, such as "do you build roofs and pergolas?" or "which brands do you install?". The first 100 by priority need none.

## 3. Topic clusters

| Cluster | Pages | Example | Needs your confirmation? |
|---|---|---|---|
| A Deck types | 21 | Elevated and second-storey, multi-level, walkout, wraparound, sloped yard | No |
| B Sizes | 27 | 16x20 deck cost (calculator preset), deck size guide | No |
| C Pricing | 27 | PVC deck cost, "What a $50,000 deck looks like" | Partly (stairs, privacy, lighting not in pricing.json) |
| D Premium design | 18 | Picture-frame borders, outdoor kitchen deck, two-tone | Curved PVC, kitchens |
| E Rooftop | 14 | Rooftop deck construction, garage rooftop | Service pages yes; guides no |
| F Covered and structures | 16 | Covered deck, pergolas, screened porch | Yes, except gazebo and under-balcony |
| G Materials and brands | 21 | Trex installation, capped composite | Brands yes |
| H Comparisons | 22 | Composite vs PVC, resurfacing vs replacement | Helical piles only |
| I Structure (education) | 13 | Frost depth and footings, signs a deck is failing | Footing method |
| J Stairs, railings, privacy | 10 | Privacy screens, wide stairs, skirting | No |
| K Lighting | 8 | Stair riser lights | Who does electrical |
| L Under-deck | 7 | Dry space under a second-storey deck | Yes |
| M Replacement | 13 | Deck replacement, PT to composite conversion | No |
| N Pools and entertainment | 10 | Above-ground pool deck, elevated hot tub deck | No |
| O Locations | 14 | 13 new areas + improving the 89 | Yes, served areas and local proof |
| P Homeowner education | 15 | Choosing a contractor, reading an estimate | Permit and code pages cite sources |
| Q Commercial | 12 | Condo deck replacement, phased programs | Yes |
| R Wellness | 14 | Outdoor sauna installation, sauna and cold plunge | Brands, prices from the configurator only |
| S Case studies | 5 | Full A to Z projects | Your details |
| T Project spotlights | 8 | Second-storey rebuild, lit stairs, privacy screens | No (real photos on site) |
| U Inspiration | 13 | Modern deck ideas, colour combinations | No (labelled concept images) |
| Hubs | 13 | /resources and one hub per cluster | Footer link approval |

## 4. Roadmap

**Batch rhythm:** 5 pages per batch. I propose the batch, you approve the topics, I build them locally, then I send a private preview link for each page. Pages go live only after your explicit approval of that batch. Up to 5 pages a day is possible once batches flow. When good topics run out, the capacity goes to improving existing pages, not to filler.

**Days 1 to 30 (phase 1, P1 pages, no confirmations needed):**
- Infrastructure first:
  - the /resources hub with cluster hubs
  - a calculator preset option (size and material, no pricing change)
  - a page template set built from the existing components
- Pages:
  - deck types (A)
  - the sizes that have no existing post (B)
  - material cost pages (C)
  - replacement (M)
  - privacy, stairs and skirting (J)
  - project spotlights from real photos (T)
- Improvements:
  - add calculator presets to the four size posts
  - link the poorly linked posts from new pages

**Days 31 to 90 (phase 2, P2):**
- Pages:
  - premium design (D)
  - comparisons (H)
  - pools and hot tubs (N)
  - homeowner education (P)
  - budget pages ($20k to $150k)
  - the verified parts of covered and rooftop (E, F)
  - brand pages you confirm (G)
  - commercial pages you confirm (Q)
- Improvements: start adding local sections to the 89 city pages, 5 to 10 per batch, starting with the cities that have real projects.

**Months 4 to 6 (phase 3):**
- wellness cluster (R)
- case studies (S), as you send details
- inspiration (U)
- structure education (I)
- new service areas (O) where you have real local work

**Months 7 to 12 (phase 4 and ongoing):**
- With Search Console connected: fix pages ranking 4 to 20, rewrite titles where clicks are low, add new topics people actually search, and consolidate overlaps with your approval.
- Keep prices updated and add new projects.

## 5. Page templates (one shared system, not 13 sites)

Every template is a different section mix of components we already have:
- hero
- trust bar
- calculator (with optional size and material preset)
- before/after slider
- 3D vs built
- photo grid
- reviews
- process panel
- form
- FAQ
- related links
- "Read more" fold

| Template | Section focus |
|---|---|
| Residential service | Hero, intro, real photos, calculator, before/after, in-depth guide, reviews, process, form, FAQ, related |
| Location | Same as today plus a new local section (housing styles, lot types, real local projects) |
| Dimension pricing | Calculator preset to the size first, cost table from pricing.json, layout and furniture guidance, form |
| Pricing resource | Cost factors table, calculator, example combinations, form |
| Material / brand | Material facts, pros and cons, photos, maintenance, calculator preset to material |
| Comparison | Side-by-side table, when to choose each, honest trade-offs, links to both material pages |
| Premium design | Large real photos and labelled concepts, feature breakdown, form |
| Educational | Direct answer first, structured explanation, cited sources with date, soft CTA |
| Commercial | Project coordination, phasing, commercial form, no residential calculator |
| Wellness | Configurator link and teaser, sauna and deck planning, wellness form |
| Case study | Project facts, before, 2D/3D, process, after, before/after slider, review if real |
| Project spotlight | Photos, what was built, materials, links to the matching service pages |
| Inspiration | Labelled concept gallery, ideas list, related real projects |

## 6. Internal linking and hubs

- **Hierarchy:**
  1. Homepage and main pages (/decks, /railings, /commercial-deck-construction, /wellness)
  2. Topic hubs under /resources
  3. Individual pages
  4. Supporting blog posts
- **Every new page gets at least:**
  - one link from its hub
  - one from a relevant main or city page
  - links from related blog posts

  It links out to its hub, 3 to 6 related pages, the matching service page and its pricing page. Anchor text is descriptive and varied, and there are no orphan pages.
- **Reaching the hub:** a discreet "Resources and planning guides" link in the footer and a card on /decks. This is a footer change, so it needs your approval. The main menu stays as is.
- **Publishing safety:** links to a new page switch on in the same release that publishes it. Unpublished pages are never linked or listed in the sitemap.

## 7. Images

- **Real photos first**, from the site's existing photo library. Each new page is assigned photos not already used on the related pages, and no page reuses the same hero across unrelated topics.
- **This session can't generate images.** For pages that need concepts (sizes, rooftop, covered, inspiration, budget pages), I'll write an exact image brief for each: subject, camera angle, materials, Ottawa house style and size. You generate the image; I name it, label it "Design inspiration" and optimize it.
- Image inventory fields: file, page, category (real project, before/after, customer render, AI concept, licensed), source, rights, alt, caption.

## 8. AI search and Google

- **Answer first:** short direct answers at the top, then detail.
- **Readable text:** tables in real HTML, and important facts written as text, not only in images or the calculator.
- **Credible signals:**
  - real photos with honest captions
  - "last updated" dates
  - sources for code and permit facts
  - only the business facts you confirm
- **Never:** hidden text, cloaking, stuffed keywords, invented authors or reviews, or promised rankings.

## 9. Tracking

New pages use the same form and scripts, so lead source, UTMs, gclid, fbclid, first and last touch, landing page, submit page and calculator data all carry over automatically. No new scripts and no duplicate conversions. Later, Search Console plus lead data will show which pages bring inquiries.

## 10. What I need from you

**Facts to confirm (each one unlocks pages):**
1. Do you build roofs over decks, pergolas, screened porches or three-season rooms?
2. Do you do rooftop decks? If yes, who does engineering, and does your insurance cover it?
3. Which decking and railing brands do you actually install? (The site shows logos for Trex, TimberTech, AZEK, Fiberon, Deckorators, MoistureShield, Envision, Regal and Fortress.) Any certifications?
4. Who does electrical for deck lighting: your crew or a licensed partner?
5. Under-deck drainage: which system, if any (for example Trex RainEscape)?
6. Footings: concrete, helical piles, or both?
7. Curved PVC decking and curved stairs: do you build them?
8. Prices for stairs, privacy walls, skirting, lighting and resurfacing (not in the calculator yet). Or should those pages explain cost factors only?
9. Which areas you serve beyond today's list (Richmond, North Gower, Navan, Kemptville, Almonte, Rockcliffe Park, the Glebe, Alta Vista, Beacon Hill, Blackburn Hamlet, Constance Bay, Ashton, Kanata Lakes).
10. Commercial: project types and sizes you've done, references you can name, condo or property manager experience.
11. Sauna brands you install (the site shows Harvia and Dundalk Leisurecraft logos).
12. Financing: do you offer it or work with a partner?
13. The price conflicts in section 1, finding 3: which text should change, and to what.

**Photos and details:**
- **The 5 case studies:** before, during and after photos, 2D/3D files, dimensions, materials, a budget range you're comfortable publishing, the general area, and customer permission.
- **Real local projects per city**, which strengthen those pages more than anything else.
- Photos of: a pool deck, a hot tub deck, a walkout basement deck, a wraparound deck, wide stairs, skirting with storage doors, and any covered or pergola work.

## 11. Limits right now

- **Google Search Console is not connected.** Connecting it (Supermetrics login, one click) gives real queries, clicks, rankings and indexing for every page.
- **No image generation in this session:** I'll provide briefs instead.
- **I can't create or name a separate conversation.** Create one called "ODP SEO Pages & Organic Growth Engine" yourself. Everything it needs is in this folder.
- **A calculator preset needs a small code change:** default size and material only, no price logic touched.
- **Old Wix text and existing titles are protected:** changes only with your approval.
