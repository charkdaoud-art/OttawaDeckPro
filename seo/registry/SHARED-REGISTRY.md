# Shared content registry (website chat + ODP Blogs chat)

`master-registry.csv` lists every indexable page on ottawadeckpro.ca, plus searches that are reserved for a page. Both chats read it before planning anything new.

## Columns
| Column | Meaning |
|---|---|
| url | Live URL. Empty on reserved rows |
| type | home, tool, service, topic (permanent SEO page), area, blog, hub, contact, legal, other, reserved |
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

## Updating
After a production build:
```
python3 seo/scripts/inventory.py
npx tsx seo/scripts/registry.ts
python3 seo/scripts/master_registry.py
```
Owner decisions on overlaps live in `OVERLAPS` in `seo/scripts/master_registry.py`. Add new ones there, not by hand in the CSV.
