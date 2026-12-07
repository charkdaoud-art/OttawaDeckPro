# Shared content registry (website chat + ODP Blogs chat)

`master-registry.csv` lists every indexable page on ottawadeckpro.ca, plus searches that are reserved for a page. Both chats read it before planning anything new.

## Columns
| Column | Meaning |
|---|---|
| url | Live URL. Empty on reserved rows |
| type | home, tool, service, topic (permanent SEO page), area, blog, hub, contact, legal, other, planned-page, planned-blog, reserved |
| owner_chat | `website` (pages, tool, templates) or `blogs` (blog posts) |
| status | published, draft or reserved |
| title, h1, canonical, indexable, in_sitemap | As built (from `existing-pages.csv`) |
| primary_keyword, secondary_keywords | The search the page owns, and the close variants it also answers |
| intent | transactional or commercial (pages), informational (posts), tool |
| overlap_rule | Owner decisions on pages and posts that touch the same search |
| link_opportunity | An internal link to add (blog posts: owned by the Blogs chat) |

## Rules
1. **One URL per search.** Before writing a post or page, check `primary_keyword` and the reserved rows. If the search is taken, improve or link to that URL instead.
2. **Pages own buying searches; posts own learning searches.** Service, topic and area pages target transactional and commercial intent. Blog posts answer educational questions and link to the matching service page or tool.
3. **Reserved for /property-insights:** "how old is my deck", "how to find out how old your deck is", "Ottawa building permit history lookup", "how to check Ottawa building permit history". No post or page targets these; link to /property-insights instead.
4. **16x20:** /post/16x20-deck-cost-ottawa owns the cost search; /16x20-deck-cost-ottawa is a lookbook (ideas and layouts) that links to it.
5. **The website chat never writes blog posts.** The Blogs chat never creates permanent pages.

6. **Before building any new page** (nightly batch included), run `python3 seo/scripts/check_blog_overlap.py`. It compares every planned page with the Blogs chat registry (`blog.json`: existing posts, the calendar and excluded topics). It fails while any overlap has no owner decision.
7. **Owner decisions** live in `decisions.json`, keyed by URL: `rejected`, `consolidate` (into another page) or `service-only` (a service page with no how-to content; the blog keeps the how-to). OP numbers never change; they are kept by URL when the list is regenerated.

## Decisions so far (owner, Dec 6 2026)
- Dropped: OP-125 signs you need a new deck, OP-307 footings and frost depth (the blog owns both).
- OP-074 sauna deck and platform and OP-075 sauna foundation planning: merged as one section of OP-071, the single sauna service page. The blog's sauna post covers the how-to and permits.
- Service pages only, no how-to: OP-046 Trex, OP-056 above-ground pool deck, OP-123 deck redesign, and the covered and pergola pages.
- Also dropped (blog owns the question): OP-289, OP-291, OP-292, OP-296, OP-314, OP-318, OP-187, OP-253, OP-193, OP-194.
- Also service pages only: OP-039, OP-040, OP-057, OP-064, OP-067, OP-149, OP-150, OP-151, OP-161, OP-162, OP-145, OP-133, OP-179, OP-256, OP-104.
- Folded into live pages: OP-099 into /pvc-decks-ottawa, OP-102 into /deck-replacement-ottawa (the cost cluster is full).

## Updating
After a production build:
```
python3 seo/scripts/inventory.py
npx tsx seo/scripts/registry.ts
python3 seo/scripts/opportunities.py
python3 seo/scripts/master_registry.py
python3 seo/scripts/check_blog_overlap.py
```
Decisions on planned pages go in `decisions.json`; overlap notes for live pages are in `OVERLAPS` in `seo/scripts/master_registry.py`. Never edit the CSVs by hand.
