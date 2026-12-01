/* Owner-approved corrections to preserved Wix text (content/blocks.json stays untouched).
   Each entry names the exact original sentence; the build fails if the original ever changes, so nothing is replaced by accident.
   Complimentary consultation model (Nov 29 2026): the FAQ answers on estimates and the old $349 design fee are updated. */
import blocksJson from '../content/blocks.json'
import type { Block } from './parse'
import townsJson from '../content/collections/towns.json'
import pricingJson from '../content/collections/pricing.json'


const DB_FROM = 'Most decks range between $40–$90 per square foot depending on materials and design'
export const COPY_OVERRIDES: { path: string; i: number; from: string; to: string; why: string }[] = [
  {
    path: '/faq', i: 17,
    from: 'Yes! We provide free on-site estimates and digital proposals. You can book yours through our website or by calling 613-639-1744.',
    to: 'Yes! Ottawa Deck Pro offers complimentary preliminary pricing, initial project consultations and professional on-site design consultations. Our team first discusses your project and approximate budget so we can give you the most relevant recommendations for your outdoor space. Call 613-639-1744 or send us your project to get started.',
    why: 'Complimentary consultation model (owner, Nov 29 2026).',
  },
  {
    path: '/faq', i: 50,
    from: 'Yes! We offer a full 3D design consultation for $349, which includes three custom renderings of your space. If you move forward with Ottawa DeckPro for construction, we apply the fee toward your project, so the design ends up being free.',
    to: 'Yes. Our complimentary professional project planning process includes realistic 3D renderings, together with a custom 2D layout and a detailed construction estimate, to help you visualize your new outdoor space before construction begins.',
    why: 'Old $349 design consultation replaced by the complimentary professional design consultation (owner, Nov 29 2026).',
  },
  {
    path: '/faq', i: 40,
    from: 'Yes, every Ottawa DeckPro project includes a 2-year workmanship warranty. Material warranties vary by manufacturer (up to 25 years for composite or PVC).',
    to: 'Yes, every Ottawa DeckPro project includes a 5-year workmanship warranty. Manufacturer warranties vary by product: up to 50 years on [Trex decking](https://www.trex.com/warranty/) and a lifetime warranty on select [TimberTech AZEK PVC](https://www.timbertech.com/about-warranties/warranty-support/) lines.',
    why: 'Workmanship warranty is now 5 years; manufacturer warranty wording updated with links to the makers (owner, Dec 1 2026).',
  },
  {
    path: '/', i: 83,
    from: 'PLANNING YOUR 2026\n\nDECK PROJECT?',
    to: 'PLANNING YOUR 2027\n\nDECK PROJECT?',
    why: 'Winter price lock campaign: 2027 projects (owner, Dec 1 2026).',
  },
  // ---- Old prices updated to the calculator (content/collections/pricing.json). Owner approved Nov 29 2026 (seo/OWNER-ANSWERS.md Q13): numbers only.
  { path: '/post/deck-cost-ottawa', i: 6, from: 'Pressure-treated wood deck: $35–$55 per sq ft', to: 'Pressure-treated wood deck: $30–$45 per sq ft', why: 'Prices to pricing.json (owner Q13).' },
  { path: '/post/deck-cost-ottawa', i: 7, from: 'Composite deck: $45–$75 per sq ft', to: 'Composite deck: $65–$100+ per sq ft', why: 'Prices to pricing.json (owner Q13).' },
  { path: '/post/deck-cost-ottawa', i: 8, from: 'PVC decking: $60–$90+ per sq ft', to: 'PVC decking: $85–$120+ per sq ft', why: 'Prices to pricing.json (owner Q13).' },
  { path: '/post/deck-cost-ottawa', i: 10, from: '12x12 deck → $6,000 – $12,000+', to: '12x12 deck → $4,300 – $14,400+', why: 'Prices to pricing.json (owner Q13): 144 sq ft, pressure-treated low to composite high, as in the site FAQ.' },
  { path: '/post/deck-cost-ottawa', i: 11, from: '16x16 deck → $12,000 – $20,000+', to: '16x16 deck → $7,700 – $25,600+', why: 'Prices to pricing.json (owner Q13): 256 sq ft, pressure-treated low to composite high, as in the site FAQ.' },
  { path: '/post/composite-vs-wood-decking-for-ottawa-homeowners-which-is-the-right-choice', i: 24, from: 'The initial cost of a wood deck in Ottawa typically ranges from $15 to $25 per square foot, depending on the type of wood and design complexity. Composite decking costs between $30 and $45 per square foot installed.', to: 'The initial cost of a wood deck in Ottawa typically ranges from $30 to $70 per square foot, depending on the type of wood and design complexity. Composite decking costs between $65 and $100+ per square foot installed.', why: 'Prices to pricing.json (owner Q13): wood = pressure-treated low to cedar high.' },
  { path: '/post/how-much-should-you-budget-for-deck-building-in-ottawa', i: 5, from: 'Deck construction costs in Ottawa typically range from $38 to $70 or more per square foot. This wide range depends on the materials, design complexity, and additional features you choose. For most homeowners, a basic deck project starts around $10,000.', to: 'Deck construction costs in Ottawa typically range from $30 to $120 or more per square foot. This wide range depends on the materials, design complexity, and additional features you choose. For most homeowners, a basic deck project starts around $10,000.', why: 'Prices to pricing.json (owner Q13): pressure-treated low to PVC high.' },
  { path: '/post/how-much-should-you-budget-for-deck-building-in-ottawa', i: 7, from: 'Small decks (100-150 sq ft): $3,800 to $10,500', to: 'Small decks (100-150 sq ft): $3,000 to $18,000', why: 'Prices to pricing.json (owner Q13): same method as the original ($30 x 100 to $120 x 150).' },
  { path: '/post/how-much-should-you-budget-for-deck-building-in-ottawa', i: 8, from: 'Medium decks (200-300 sq ft): $7,600 to $21,000', to: 'Medium decks (200-300 sq ft): $6,000 to $36,000', why: 'Prices to pricing.json (owner Q13): $30 x 200 to $120 x 300.' },
  { path: '/post/how-much-should-you-budget-for-deck-building-in-ottawa', i: 9, from: 'Large decks (400+ sq ft): $15,200 and up', to: 'Large decks (400+ sq ft): $12,000 and up', why: 'Prices to pricing.json (owner Q13): $30 x 400.' },
  { path: '/post/how-much-should-you-budget-for-deck-building-in-ottawa', i: 13, from: 'Pressure-treated wood is the most affordable option, costing about $35 to $45 per square foot installed. It’s durable but requires regular maintenance like staining or sealing to prevent rot and weather damage.', to: 'Pressure-treated wood is the most affordable option, costing about $30 to $45 per square foot installed. It’s durable but requires regular maintenance like staining or sealing to prevent rot and weather damage.', why: 'Prices to pricing.json (owner Q13).' },
  { path: '/post/how-much-should-you-budget-for-deck-building-in-ottawa', i: 14, from: 'Composite decking costs more, typically $55 to $70+ per square foot installed. Made from recycled wood fibers and plastic, composite decks resist fading, staining, and require less upkeep. This option suits homeowners looking for long-term durability and a modern look.', to: 'Composite decking costs more, typically $65 to $100+ per square foot installed. Made from recycled wood fibers and plastic, composite decks resist fading, staining, and require less upkeep. This option suits homeowners looking for long-term durability and a modern look.', why: 'Prices to pricing.json (owner Q13).' },
  { path: '/post/top-5-benefits-of-custom-deck-building-for-ottawa-homeowners', i: 32, from: 'On average, Ottawa homeowners can expect to pay between $30 and $60 per square foot for a custom deck, depending on these factors. Ottawa Deck Pro offers detailed quotes to help you understand costs upfront and choose options that fit your budget.', to: 'On average, Ottawa homeowners can expect to pay between $30 and $120+ per square foot for a custom deck, depending on these factors. Ottawa Deck Pro offers detailed quotes to help you understand costs upfront and choose options that fit your budget.', why: 'Prices to pricing.json (owner Q13): pressure-treated low to PVC high.' },
  // the same FAQ answer on all 20 deck builder city pages
  ...Object.entries(blocksJson as Record<string, Block[]>).filter(([p]) => p.startsWith('/deck-builder-')).map(([path, bl]) => ({
    path, i: bl.findIndex((b) => b.x === DB_FROM), from: DB_FROM, to: 'Most decks range between $30–$120+ per square foot depending on materials and design', why: 'Prices to pricing.json (owner Q13): pressure-treated low to PVC high.',
  })),
]
if (COPY_OVERRIDES.filter((o) => o.from === DB_FROM && o.i >= 0).length !== 20) throw new Error('expected the old $40–$90 answer on all 20 deck builder pages')

const raw = blocksJson as Record<string, Block[]>
export const BLOCKS: Record<string, Block[]> = Object.fromEntries(Object.entries(raw).map(([p, bl]) => [p, bl.map((b) => ({ ...b }))]))
for (const o of COPY_OVERRIDES) {
  const b = BLOCKS[o.path]?.[o.i]
  if (!b || b.x !== o.from) throw new Error(`copy override no longer matches ${o.path}[${o.i}]`)
  b.x = o.to
}

/* Batch 2 (owner brief Dec 1 2026): rewritten town pages (content/collections/towns.json).
   The Wix text on these pages is replaced; every image, stat, testimonial, brand strip, form and /contacts button stays in place,
   so the page keeps the same layout and section order. Prices come from pricing.json ({p:id}, {r:id}). */
export const TOWNS = (townsJson as any).towns as Record<string, { title: string; desc: string; prefer?: string; video?: string; hero: string; intro: [string, string][]; local: [string, string][]; makeover: [string, string][]; why: [string, string][]; faq: [string, string][]; fences: string; cta: [string, string][] }>
const PRICING = pricingJson as any
const fillPrice = (t: string) => t
  .replace(/\{p:(\w+)\}/g, (_, id) => { const m = PRICING.materials.find((x: any) => x.id === id); if (!m) throw new Error('unknown price ' + id); return `$${m.low} to $${m.high}${m.plus ? '+' : ''}` })
  .replace(/\{r:(\w+)\}/g, (_, id) => { const r = PRICING.railings.find((x: any) => x.id === id); if (!r) throw new Error('unknown railing ' + id); return `$${r.low} to $${r.high}` })
const mk = (list: [string, string][]): Block[] => list.map(([t, x]) => ({ t, x: fillPrice(x) }))
for (const [path, town] of Object.entries(TOWNS)) {
  const o = BLOCKS[path]
  if (!o) throw new Error('town page not found: ' + path)
  const at = (re: RegExp, t?: string) => { const i = o.findIndex((b) => (!t || b.t === t) && re.test((b.x || '').trim())); if (i < 0) throw new Error(`${path}: section ${re} not found`); return i }
  const h1 = o.findIndex((b) => b.t === 'h1')
  const heroP = o.findIndex((b, i) => i > h1 && b.t === 'p')
  const intro = at(/^Ottawa.s Trusted Deck Builders$/, 'h2')
  const work = at(/^OUR WORK$/, 'h3')
  const local = at(/^#\s*1 DECK BUILDER/i, 'h2')
  const quote = o.slice(intro, work).find((b) => b.t === 'a' && b.h === '/contacts')
  const estimate = [...o].reverse().find((b) => b.t === 'a' && b.h === '/contacts')
  const group = (re: RegExp) => { const i = at(re, 'h2'); const g = [o[i]]; for (let j = i + 1; j < o.length && (o[j].t === 'h5' || o[j].t === 'img'); j++) g.push(o[j]); return g }
  const head = o.slice(0, intro).map((b, i) => (i === heroP ? { ...b, x: town.hero } : b))
  BLOCKS[path] = [
    ...head,
    ...mk(town.intro), ...(quote ? [quote] : []),
    ...o.slice(work, local),
    ...mk(town.local),
    ...group(/^HOW OUR CLIENTS DESCRIBE US$/),
    ...mk(town.makeover),
    ...mk(town.why),
    ...group(/^HIGH-PERFORMANCE MATERIALS/),
    ...mk(town.faq),
    { t: 'p', x: town.fences },
    ...mk(town.cta), ...(estimate ? [estimate] : []),
  ]
}
