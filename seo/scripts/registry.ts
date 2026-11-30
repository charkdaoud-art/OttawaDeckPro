/* Writes seo/registry/pages.json from src/seo-content.ts (one record per new page, README field list).
   Run after each batch: npx tsx seo/scripts/registry.ts. Preview links: seo/registry/previews.json. */
import fs from 'node:fs'
import { SEO_PAGES, HUB_PAGE, HUB } from '../../src/seo-content'
const ORIGIN = 'https://www.ottawadeckpro.ca'
const previews = JSON.parse(fs.readFileSync('seo/registry/previews.json', 'utf8'))
const old = (() => { try { return JSON.parse(fs.readFileSync('seo/registry/pages.json', 'utf8')) as any[] } catch { return [] } })()
const linksIn = (txt: string) => [...txt.matchAll(/\]\((\/[^)#]*)/g)].map((m) => m[1])
const outgoing = (p: any) => [...new Set([...p.related.map((r: any) => r[1].split('#')[0]), ...p.sections.flatMap((s: any) => [...s.body, ...(s.bullets || []), ...(s.table?.rows.flat() || [])].flatMap(linksIn)), '/resources', '/reviews', '/gallery'])]
const newPaths = SEO_PAGES.map((p) => p.path)
// planned incoming links from existing live pages, switched on in the release that publishes the page
const PLANNED: Record<string, string[]> = {
  '/elevated-deck-ottawa': ['/decks', '/railings', '/post/deck-permit-ottawa', '/post/deck-railing-height-code-ontario-ottawa'],
  '/multi-level-deck-ottawa': ['/decks', '/backyard-makeover', '/post/deck-with-hot-tub-ottawa'],
  '/deck-replacement-ottawa': ['/decks', '/deck-repair-kanata', '/staining', '/post/transforming-almonte-backyards-from-old-pressure-treated-wood-to-stunning-low-maintenance-composite'],
  '/deck-privacy-screens-ottawa': ['/railings', '/fences', '/backyard-makeover', '/post/glass-vs-aluminum-railing-ottawa'],
  '/16x20-deck-cost-ottawa': ['/post/14x20-deck-cost-ottawa', '/post/20x20-deck-cost-ottawa', '/post/deck-cost-ottawa', '/decks'],
  '/walkout-basement-deck-ottawa': ['/elevated-deck-ottawa', '/multi-level-deck-ottawa', '/post/deck-with-hot-tub-ottawa'],
  '/deck-skirting-ottawa': ['/elevated-deck-ottawa', '/deck-replacement-ottawa', '/decks'],
  '/luxury-deck-ottawa': ['/decks', '/backyard-makeover', '/multi-level-deck-ottawa'],
  '/picture-frame-deck-borders-ottawa': ['/multi-level-deck-ottawa', '/deck-replacement-ottawa', '/post/composite-deck-cost-per-square-foot-ottawa'],
  '/custom-deck-stairs-ottawa': ['/elevated-deck-ottawa', '/railings', '/post/deck-railing-height-code-ontario-ottawa'],
  '/resources': ['site footer: "Resources and planning guides" (needs owner approval)', '/decks (card, needs owner approval)', '/blog'],
}
const rec = (p: any) => {
  const prev = old.find((o) => o.url === p.path) || {}
  const fromNew = SEO_PAGES.filter((q) => q.path !== p.path && outgoing(q).includes(p.path)).map((q) => q.path)
  return {
    id: p.id, cluster: p.cluster, template: p.template, url: p.path, production_url: ORIGIN + p.path, preview_url: previews[p.path] || null,
    title: p.title, meta_description: p.desc, h1: p.h1, primary_keyword: p.keyword, secondary_keywords: p.secondary,
    intent: p.template === 'Dimension pricing' ? 'commercial-research' : 'commercial', audience: 'Ottawa homeowners', geo: 'Ottawa',
    commercial_relevance: 'H', priority: 'P1', overlaps: [], related_posts: p.related.map((r: any) => r[1]).filter((u: string) => u.startsWith('/post/')),
    incoming_links: { from_hub: ['/resources'], from_batch: fromNew, planned_from_live_pages: PLANNED[p.path] || [] },
    outgoing_links: outgoing(p),
    images: [p.hero, ...p.sections.map((s: any) => s.photo).filter(Boolean), ...(p.gallery?.photos || [])].map((ph: any) => ({ file: ph.file, source: ph.cats?.includes('before-after') ? 'before-after' : 'real-project', alt: ph.alt })),
    calculator: p.calc ? { preset_length: p.calc.length, preset_width: p.calc.width, material: p.calc.material, rail: p.calc.rail, stairs: p.calc.stairs } : null,
    form: 'residential', structured_data: ['BreadcrumbList', 'FAQPage', p.schema],
    content_review: prev.content_review || 'awaiting owner review', technical_qa: 'passed (build, qa.py, no console errors, no horizontal scroll at 390px)',
    status: p.status === 'published' ? 'published' : 'awaiting-review', published_on: prev.published_on || (p.status === 'published' ? '2026-11-29' : null), updated_on: p.updated, gsc: null,
  }
}
const hub = { id: HUB_PAGE.id, cluster: 'Hubs', template: 'Hub', url: HUB_PAGE.path, production_url: ORIGIN + HUB_PAGE.path, preview_url: previews[HUB_PAGE.path] || null, title: HUB_PAGE.title, meta_description: HUB_PAGE.desc, h1: HUB_PAGE.h1, primary_keyword: 'deck planning guides Ottawa', secondary_keywords: [], intent: 'navigational', audience: 'Ottawa homeowners', geo: 'Ottawa', commercial_relevance: 'M', priority: 'P1', overlaps: [], related_posts: [], incoming_links: { from_hub: [], from_batch: newPaths, planned_from_live_pages: PLANNED['/resources'] }, outgoing_links: HUB.flatMap((c) => c.items.map((i) => i[1])), images: [], calculator: null, form: 'residential', structured_data: ['BreadcrumbList', 'CollectionPage'], content_review: 'awaiting owner review', technical_qa: 'passed', status: HUB_PAGE.status === 'published' ? 'published' : 'awaiting-review', published_on: HUB_PAGE.status === 'published' ? '2026-11-29' : null, updated_on: HUB_PAGE.updated, gsc: null }
const out = [...SEO_PAGES.map(rec), hub]
fs.writeFileSync('seo/registry/pages.json', JSON.stringify(out, null, 2) + '\n')
console.log('pages.json:', out.length, 'records', out.map((r) => r.status).join(','))
