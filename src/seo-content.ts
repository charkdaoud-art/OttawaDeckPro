/* Permanent SEO pages (seo/README.md). One record per page; src/seopages.tsx renders them.
   status 'draft' = preview builds only, noindex, never in the sitemap or linked from live pages.
   status 'published' = production. Flip only after the owner approves the batch.
   Prices: tokens are filled from content/collections/pricing.json at build time, so every page matches the calculator.
     {p:pt}            per sq ft range for a material
     {deck:320:pt}     installed range for that area
     {r:aluminum}      per linear ft range for a railing
     {rail:48:glass}   range for that length of railing
     {steps:14}        stairs, owner range $250 to $700 per step (OWNER-ANSWERS Q8)
     {sum:320:composite:48:aluminum:3}  deck + railing + steps total
     {area:40000:composite}  deck surface a budget covers (budget / high to budget / low, nearest 10 sq ft)
   Facts: only seo/OWNER-ANSWERS.md, src/site.ts and content/collections/*. No certification claims. */
import { PHOTOS, type Photo } from './site'

export type Src = [string, string] // label, url
export type Section = { id: string; eyebrow?: string; h2: string; body: string[]; bullets?: string[]; table?: { head: string[]; rows: string[][]; note?: string }; photo?: Photo; caption?: string }
export type Related = [string, string, string] // label, href, one line
export type SeoPage = {
  id: string
  path: string
  status: 'draft' | 'published'
  cluster: string
  template: string
  title: string
  desc: string
  h1: string
  eyebrow: string
  lead: string
  hero: Photo
  answer: string
  keyword: string
  secondary: string[]
  sections: Section[]
  gallery?: { eyebrow: string; h2: string; sub: string; photos: Photo[] }
  calc?: { material: 'pt' | 'cedar' | 'composite' | 'pvc'; length: number; width: number; rail: 'none' | 'wood' | 'aluminum' | 'glass'; stairs: 'none' | 'short' | 'flight'; title: string; text: string }
  beforeAfter?: string[] // ids in content/collections/beforeAfter.json
  designVsBuilt?: boolean
  reviews?: string[] // reviewer names from content/collections/reviews.json, quoted verbatim
  faqs: [string, string][]
  related: Related[]
  sources?: Src[]
  updated: string
  schema: 'Service' | 'Article'
  serviceType?: string
  estimateHeading?: string
  estimatePhoto: Photo // not used elsewhere on the page
}

const OTTAWA_PERMITS: Src = ['City of Ottawa: do I need a building permit for a deck? (checked Nov 29 2026)', 'https://ottawa.ca/en/planning-development-and-construction/building-and-renovating/do-i-need-building-permit/decks']
const OBC: Src = ['Government of Ontario: the 2024 Ontario Building Code, O. Reg. 163/24, in effect since January 1 2025 (checked Nov 29 2026)', 'https://www.ontario.ca/page/2024-ontario-building-code']
const ZONING_65: Src = ['City of Ottawa Zoning By-law 2008-250, Part 2, Section 65: permitted projections (checked Nov 29 2026)', 'https://documents.ottawa.ca/sites/default/files/zoning_bylaw_part2_section%2065_en.pdf']
const FENCE_BYLAW: Src = ['City of Ottawa: Fence By-law 2003-462 (checked Nov 29 2026)', 'https://ottawa.ca/en/fence-law-no-2003-462']

const X = PHOTOS
/* Real project photos already in public/img (re-hosted from the old site) that are not in PHOTOS.
   Kept here, not in site.ts, so the live gallery does not change. Alt text describes only what is visible. */
const E = {
  diamondAerial: { file: 'composite-deck-diamond-inlay-privacy-screens-ottawa.webp', alt: 'Aerial view of a composite deck with two contrasting diamond inlays, black aluminum railing and decorative privacy panels', cats: ['composite', 'railings'], w: 1000, h: 749 },
  wideStairs: { file: 'grey-composite-deck-wide-stairs-kanata.webp', alt: 'Grey composite deck with full-width steps behind a townhouse, between PVC privacy fences', cats: ['composite'], w: 1000, h: 750 },
  groundWrap: { file: 'composite-deck-wraparound-stairs-client-review-ottawa.webp', alt: 'Large ground-level composite deck with steps wrapping its edges across the back of a two-storey home', cats: ['composite'], w: 1000, h: 750 },
  modernRail: { file: 'modern-deck-railing-ottawa.webp', alt: 'Raised grey composite deck with black aluminum railing and black lattice skirting beside a brick home', cats: ['composite', 'railings'], w: 1000, h: 666 },
  backyardBlack: { file: 'backyard-deck-black-railing-ottawa.webp', alt: 'Long low composite deck with black aluminum railing, a dining set under an umbrella and a BBQ', cats: ['composite', 'railings'], w: 1000, h: 750 },
  floatingGrey: { file: 'floating-composite-deck-ottawa.webp', alt: 'Ground-level grey composite deck with a darker border board, set on a gravel bed', cats: ['composite'], w: 1000, h: 750 },
  twoLevelTown: { file: 'two-level-composite-deck-ottawa.webp', alt: 'Two-level composite deck at a townhouse with black aluminum railing and lit stairs to a lower deck', cats: ['composite', 'railings'], w: 1000, h: 750 },
} satisfies Record<string, Photo>

export const SEO_PAGES: SeoPage[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-001', path: '/elevated-deck-ottawa', status: 'published', cluster: 'A General construction', template: 'Residential service',
    title: 'Elevated and Second-Storey Decks in Ottawa | Ottawa Deck Pro',
    desc: 'Elevated and second-storey decks in Ottawa: helical pile or concrete footings, code guards, permit drawings, stairs and a dry space below. Get your free estimate.',
    h1: 'Elevated and second-storey decks in Ottawa',
    eyebrow: 'Raised decks, built right',
    lead: 'Decks off a main floor or above a walkout, set on footings below the frost line, with code-height guards, safe stairs and a plan for the space underneath.',
    hero: X.treetopDeck,
    keyword: 'elevated deck Ottawa', secondary: ['second storey deck Ottawa', 'raised deck builder Ottawa', 'deck above walkout basement', 'high deck Ottawa'],
    answer: 'An elevated deck is a deck whose walking surface sits well above the yard, usually off a main floor or above a walkout basement. In Ottawa, a deck attached to the house more than 600 mm (24 in) above grade needs a building permit and a guard. We design the deck, prepare the permit drawings, set the footings below the frost line (we prefer helical piles), frame it and finish it in composite, PVC or wood.',
    sections: [
      {
        id: 'who', eyebrow: 'Is it right for your home?', h2: 'When an elevated deck makes sense',
        body: [
          'Many Ottawa homes have a back door well above the yard: a main floor over a walkout basement, a lot that falls away to the back, or a raised bungalow. A deck at floor level turns that door into a real outdoor room instead of a landing and a long flight of stairs.',
          'The trade-offs are real, so plan for them. An elevated deck needs more structure than a ground-level deck: taller posts, beams, more footings, guards on every open side and a longer stair run. It is also more visible to neighbours, and it shades whatever sits below it.',
        ],
        bullets: [
          'Best for: walkout basements, sloped lots, raised main floors, and yards where you want the view.',
          'Plan for: privacy on the sides that face neighbours, a stair layout that does not eat the yard, and what happens under the deck.',
          'Think twice if: the main floor is only a few steps up. A low deck or a [multi-level deck](/multi-level-deck-ottawa) may fit better.',
        ],
        photo: X.secondStoreyGlass, caption: 'Real Ottawa Deck Pro project: second-storey composite deck with black-framed glass railing.',
      },
      {
        id: 'structure', eyebrow: 'What holds it up', h2: 'How we build an elevated deck',
        body: ['Height magnifies every shortcut. These are the parts we spend the most time on, and the questions worth asking any contractor about a raised deck.'],
        table: {
          head: ['Part', 'What we do', 'Why it matters on a raised deck'],
          rows: [
            ['Footings', 'Helical piles (our preferred method) or concrete footings, set below the frost line.', 'Ottawa frost can heave shallow footings. On a tall deck, a small heave shows up as a sloped floor or a racked railing.'],
            ['Posts and beams', 'Sized for the height and span on the permit drawings.', 'Tall posts and long spans carry the whole load. They are designed, not guessed.'],
            ['Ledger', 'Fastened to the house structure and flashed so water stays out of the wall.', 'The ledger is one of the most important parts of an attached deck. Poor flashing lets water into the house.'],
            ['Framing', 'Pressure-treated frame at the joist spacing your decking requires, with joist tape on top.', 'Composite and PVC boards need tighter spacing than wood. Joist tape helps protect the frame under the boards.'],
            ['Guards', 'Aluminum, glass or wood guards at code height on every open side.', 'A guard is required above 600 mm, and the minimum height goes up again above 1.8 m.'],
            ['Stairs', 'A stair run with landings where the height calls for them.', 'On a second-storey deck the stairs are often the biggest design decision in the yard.'],
          ],
        },
      },
      {
        id: 'rules', eyebrow: 'Permits and code', h2: 'Permits, guards and zoning for raised decks in Ottawa',
        body: [
          'These are the rules homeowners ask about most. They are summarized from the sources listed at the bottom of this page. Your lot, zone and design decide what applies, so treat this as a starting point, not a ruling.',
        ],
        bullets: [
          'Permit: the City of Ottawa requires a building permit when a deck attached to or next to the house has a walking surface more than 600 mm (24 in) above grade, and for any elevated deck that provides the principal access to a building.',
          'Guards: the Ontario Building Code requires a guard where the walking surface is more than 600 mm above the ground next to it. For a house deck, the guard is at least 900 mm (about 36 in) high when the deck is 1.8 m (about 6 ft) or less above grade, and at least 1,070 mm (about 42 in) when it is higher. More in our [railing height guide](/post/deck-railing-height-code-ontario-ottawa).',
          'Side screens: Ottawa’s zoning by-law requires a 1.5 m high opaque screen where a deck or balcony above the first floor is within 1.5 m of an exterior side wall or an interior side lot line of a residential lot. See [deck privacy screens](/deck-privacy-screens-ottawa).',
          'Projection: on some lots, the zoning by-law limits how far a deck above the first floor can project into the rear yard. We check your zoning before we design.',
        ],
      },
      {
        id: 'stairs', eyebrow: 'Getting down to the yard', h2: 'Stairs for a second-storey deck',
        body: [
          'Each step rises roughly 7 to 8 inches, so a deck about 9 to 10 ft above the yard usually needs 14 to 16 steps. Where that run lands decides how much of your yard you keep. Common answers are a straight run along the house, a run that turns at a landing, or stairs that drop to a lower platform first.',
          'Stairs are priced per step: {p-steps} depending on the material (wood or PVC) and the style, such as picture-frame or waterfall stairs. As an example, 14 steps works out to about {steps:14}. Lit risers use low-voltage, plug-in lighting.',
        ],
        photo: X.glassStairs, caption: 'Real Ottawa Deck Pro project: black aluminum stair railing with glass panels on a second-storey deck.',
      },
      {
        id: 'below', eyebrow: 'The space underneath', h2: 'Make the space under the deck useful',
        body: [
          'The area under a second-storey deck can be wasted, or it can be a covered patio, a dry storage room or a shaded spot beside a walkout door. Decide early, because it changes the framing.',
        ],
        bullets: [
          'Dry space below: we install under-deck drainage with Trex RainEscape, which carries water away under the decking so the area below stays dry. We have installed it on many decks.',
          'Storage: composite skirting with a matching door closes in the space and keeps animals out. It needs to leave room for air so the frame can dry.',
          'Lighting: low-voltage, plug-in lights on stairs, posts and under the deck.',
        ],
        photo: X.raisedStorage, caption: 'Real Ottawa Deck Pro project: raised composite deck with lit stairs and enclosed under-deck storage.',
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What an elevated deck costs in Ottawa',
        body: [
          'The deck surface itself is priced like any deck: about {p:pt} per sq ft in pressure-treated wood, {p:cedar} in cedar, {p:composite} in composite and {p:pvc} in PVC, installed and before tax. Railing runs about {r:aluminum} per linear ft for aluminum and {r:glass} for glass.',
          'Height adds cost through the parts above: more and taller posts, beams, guards on every side, a longer stair run and the permit. The calculator below gives you a starting range for the deck, railing and a stair allowance. It does not add a premium for height, so we confirm the structure and the stair count at the on-site consultation.',
        ],
        table: {
          head: ['Cost driver', 'Why it moves the price'],
          rows: [
            ['Height above grade', 'Taller posts, more bracing and a longer stair run.'],
            ['Number of footings', 'Set by the deck size, the beam layout and the soil. Helical piles or concrete.'],
            ['Stair count and style', '{p-steps} per step, by material and style.'],
            ['Guard type and length', 'Wood, aluminum or glass, priced per linear ft.'],
            ['Under-deck drainage and skirting', 'Optional, and best planned before framing.'],
            ['Removing an old deck', 'Removal and disposal are priced into a replacement quote.'],
            ['Access', 'Tight side yards and fences make it harder to bring in materials and equipment.'],
          ],
        },
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Raised decks we built in Ottawa', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.elevatedScreen, X.hazeldean, X.whiteRailRear, X.ptBalcony, X.elevatedPrivacy, X.greyStairs] },
    calc: { material: 'composite', length: 16, width: 12, rail: 'aluminum', stairs: 'flight', title: 'Price your elevated deck.', text: 'Set the size, material and railing for a starting range. The full-flight stair option is a typical allowance; tall stair runs are confirmed per step at the site visit.' },
    beforeAfter: ['ba-second-storey-rebuild'],
    reviews: ['Subi', 'Marie A.', 'Peggea B'],
    faqs: [
      ['Do I need a permit for a second-storey deck in Ottawa?', 'Almost always. The City requires a permit when a deck attached to or next to the house is more than 600 mm (24 in) above grade, and for any elevated deck that is the principal access to the building. We prepare the permit drawings and handle submission and inspections as part of the project.'],
      ['How high does the railing need to be on an elevated deck?', 'For a house deck, at least 900 mm (about 36 in) when the deck is 1.8 m (about 6 ft) or less above grade, and at least 1,070 mm (about 42 in) when it is higher. Stairs need their own handrails and guards.'],
      ['Helical piles or concrete footings for a raised deck?', 'Both work when they are set below the frost line. We prefer helical piles: they are steel posts screwed into the ground, they install quickly with little digging, and they suit tight yards and poor soil. Concrete footings are the other common option.'],
      ['Can the space under my deck stay dry?', 'Yes, with an under-deck drainage system. We install Trex RainEscape, which sits on the framing under the decking and carries water away, so the area below can be a covered patio or storage. It has to be planned before the decking goes on.'],
      ['Does an elevated deck cost more than a ground-level deck?', 'Usually, yes. The decking costs the same per square foot, but height adds posts, beams, guards on every open side, a longer stair run and a permit. How much more depends mostly on the height and the stair count.'],
      ['How long does it take to build?', 'Permits take a few weeks in busy season. Once the permit and materials are ready, most standard decks take one to two weeks on site. Larger or more complex builds take longer, and weather can shift dates.'],
    ],
    related: [
      ['Multi-level decks', '/multi-level-deck-ottawa', 'Step down to the yard in stages instead of one tall flight.'],
      ['Walkout basement decks', '/walkout-basement-deck-ottawa', 'An upper deck and a usable space below.'],
      ['Custom deck stairs', '/custom-deck-stairs-ottawa', 'Stair runs, landings and lighting.'],
      ['Deck skirting', '/deck-skirting-ottawa', 'Close in or store under a raised deck.'],
      ['Deck privacy screens', '/deck-privacy-screens-ottawa', 'Aluminum and PVC screens for raised decks that face neighbours.'],
      ['Deck replacement', '/deck-replacement-ottawa', 'Replacing a tired second-storey deck.'],
      ['Railings', '/railings', 'Aluminum and glass railing collections.'],
      ['Do I need a deck permit in Ottawa?', '/post/deck-permit-ottawa', 'The permit rules in plain language.'],
      ['Deck railing height code in Ontario', '/post/deck-railing-height-code-ontario-ottawa', 'Guard heights, balusters and stairs.'],
      ['Deck cost in Ottawa', '/post/deck-cost-ottawa', 'Our full pricing guide.'],
    ],
    sources: [OTTAWA_PERMITS, OBC, ZONING_65],
    updated: '2026-11-29', schema: 'Service', serviceType: 'Elevated deck construction',
    estimateHeading: 'Plan your raised deck with us.', estimatePhoto: X.evening,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-002', path: '/multi-level-deck-ottawa', status: 'published', cluster: 'A General construction', template: 'Residential service',
    title: 'Multi-Level Decks in Ottawa | Design and Build | Ottawa Deck Pro',
    desc: 'Multi-level decks designed in 3D and built in Ottawa. Separate zones for dining, lounging and a hot tub, wide connecting steps and sloped-yard solutions.',
    h1: 'Multi-level decks in Ottawa',
    eyebrow: 'Two levels, one design',
    lead: 'Two or more platforms joined by wide steps, designed in 3D first so every level, stair and zone fits your yard and the way you use it.',
    hero: X.twoLevel,
    keyword: 'multi level deck Ottawa', secondary: ['two level deck Ottawa', 'tiered deck', 'split level deck Ottawa', 'deck for sloped yard'],
    answer: 'A multi-level deck is two or more platforms at different heights, joined by steps. It suits sloped yards, homes with a high back door, and backyards that need separate zones for dining, lounging or a hot tub. Each level has its own framing and footings, so it usually costs more than one flat deck of the same area. In return it fits the site better and avoids one tall, imposing structure.',
    sections: [
      {
        id: 'when', eyebrow: 'Why two levels', h2: 'When a multi-level deck is the right answer',
        body: [
          'Most of our multi-level decks start with a problem a single deck cannot solve well. The back door is high, but a full-height deck would tower over the yard. The lot slopes, so a flat deck would be at waist height on one side and well up on the other. Or the family wants a dining area by the kitchen and a lounge or hot tub zone that feels separate.',
        ],
        bullets: [
          'Sloped lots: platforms step down with the grade, so no part of the deck sits needlessly high.',
          'High back doors: an upper landing at floor level, then a larger main deck closer to the yard.',
          'Zones: dining, lounging, a hot tub or a fire table each get their own space and height.',
          'Pools and patios: a lower level can meet a pool deck, a paver patio or the lawn at the right height.',
        ],
        photo: X.twoLevelWhite, caption: 'Real Ottawa Deck Pro project: grey composite ground-level deck with a raised deck and white aluminum railing above.',
      },
      {
        id: 'layouts', eyebrow: 'Layout ideas', h2: 'Common multi-level layouts',
        body: ['These are starting points. The right layout comes from your door heights, the slope, the sun and where you actually sit.'],
        table: {
          head: ['Layout', 'How it works', 'Good for'],
          rows: [
            ['Upper landing, lower main deck', 'A small platform at the door, a few wide steps, then the main deck nearer the yard.', 'High back doors where a full-height deck would be imposing.'],
            ['Two equal zones', 'Two platforms of similar size, one or two steps apart.', 'Separating dining from lounging on a flat or gently sloped yard.'],
            ['Cascading platforms', 'Three or more levels that follow the grade.', 'Steep lots and yards that drop toward a view.'],
            ['Upper deck over a lower deck', 'A raised deck with a ground-level deck or patio below it.', 'Walkout basements, with covered space under the upper level.'],
            ['Wraparound steps', 'Wide steps that run along one or more sides between levels.', 'Casual seating and a softer transition to the yard.'],
          ],
        },
      },
      {
        id: 'details', eyebrow: 'Design details', h2: 'Details that make two levels feel like one design',
        body: [
          'A multi-level deck works when it reads as one piece. We carry the same decking, borders and railing through every level and make the steps between them generous.',
        ],
        bullets: [
          'Wide connecting steps, in picture-frame or waterfall style, that double as seating.',
          'Picture-frame borders and inlays that outline each level. See the diamond inlay below.',
          'Low-voltage, plug-in riser and post lights so the level changes are visible at night.',
          'Guards only where the code calls for them (above 600 mm), so lower levels can stay open to the yard.',
          'Curved PVC edges and curved stairs, bent on site with a heat-bending machine, where a soft line suits the design.',
        ],
        photo: X.multiLevel, caption: 'Real Ottawa Deck Pro project: multi-level composite deck with a diamond inlay and black railing.',
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What a multi-level deck costs in Ottawa',
        body: [
          'Start with the total area. The decking is priced the same per square foot as any deck: about {p:pt} in pressure-treated wood, {p:cedar} in cedar, {p:composite} in composite and {p:pvc} in PVC, installed and before tax.',
          'Two levels then add cost through extra framing and footings at each level, the steps between levels ({p-steps} per step), any guards on the upper level, and borders or inlays. Enter the combined size in the calculator below for a starting range, then we price each level at the on-site consultation.',
        ],
        table: {
          head: ['Cost driver', 'Why it moves the price'],
          rows: [
            ['Number of levels', 'Each level has its own framing, beams and footings.'],
            ['Height of the upper level', 'Above 600 mm it needs guards and usually a permit.'],
            ['Steps between levels', '{p-steps} per step, by material and style.'],
            ['Borders, inlays and curves', 'More cuts and framing, and more labour.'],
            ['Lighting and skirting', 'Optional, planned with the framing.'],
          ],
        },
      },
      {
        id: 'design', eyebrow: 'See it first', h2: 'Why we design multi-level decks in 3D',
        body: [
          'Level changes are hard to picture from a sketch. After the on-site consultation you get a detailed estimate, a 2D layout and realistic 3D renderings, so you can see the step heights, the sightlines from the kitchen and where furniture sits on each level before anything is built. The project below is a real example: the 3D design the client approved, and the deck our crew built from it.',
        ],
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Multi-level decks we built', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.litScreenPorch, X.aerialDeck, X.porchStairsLit, X.frameStairs, X.wrapStairs, X.brownStairs] },
    designVsBuilt: true,
    calc: { material: 'composite', length: 20, width: 16, rail: 'aluminum', stairs: 'short', title: 'Price your multi-level deck.', text: 'Enter the combined size of all levels for a starting range. Steps between levels and the framing for each level are confirmed at the site visit.' },
    beforeAfter: ['ba-stittsville-covered'],
    reviews: ['Navpreet Saini', 'Stephanie Grace Moneva', 'Ali Lew'],
    faqs: [
      ['Is a multi-level deck more expensive than a single-level deck?', 'Usually a little, for the same total area. Each level needs its own framing and footings, and the steps between levels are priced per step. On a sloped lot it can balance out, because no part of the deck has to be built as high.'],
      ['Do lower levels need a railing?', 'Only where the walking surface is more than 600 mm (about 24 in) above the ground next to it. That is why lower levels can often stay open, with steps instead of a guard.'],
      ['Can a hot tub go on one of the levels?', 'Often, on the lowest level or on its own pad, but a hot tub is heavy and needs a structure designed for its weight. We plan it into the drawings from the start. Our [hot tub deck guide](/post/deck-with-hot-tub-ottawa) covers the layout options.'],
      ['Does a multi-level deck need a permit?', 'It depends on height. In Ottawa, a deck attached to the house more than 600 mm above grade needs a permit, so an upper level off a raised door usually does. We prepare the drawings and handle the permit.'],
      ['Does a multi-level deck work on a flat yard?', 'It can. One or two steps between a dining level and a lounge level is enough to separate the spaces, even on flat ground.'],
    ],
    related: [
      ['Elevated and second-storey decks', '/elevated-deck-ottawa', 'When the back door is a full storey up.'],
      ['Luxury deck construction', '/luxury-deck-ottawa', 'Premium materials and details.'],
      ['Picture-frame deck borders', '/picture-frame-deck-borders-ottawa', 'Borders that outline each level.'],
      ['Deck replacement', '/deck-replacement-ottawa', 'Rebuilding an old deck as a new layout.'],
      ['16x20 deck cost', '/16x20-deck-cost-ottawa', 'Prices and layouts for a 320 sq ft deck.'],
      ['Deck ideas with a hot tub', '/post/deck-with-hot-tub-ottawa', 'Layouts for a deck with a hot tub.'],
      ['Decks', '/decks', 'Materials and the deck cost calculator.'],
      ['Gallery', '/gallery', 'More completed projects.'],
    ],
    sources: [OTTAWA_PERMITS, OBC],
    updated: '2026-11-29', schema: 'Service', serviceType: 'Multi-level deck construction',
    estimateHeading: 'Design your multi-level deck.', estimatePhoto: X.greyRaised,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-003', path: '/deck-replacement-ottawa', status: 'published', cluster: 'M Replacement', template: 'Residential service',
    title: 'Deck Replacement in Ottawa | Remove and Rebuild | Ottawa Deck Pro',
    desc: 'Deck replacement in Ottawa: we remove the old deck, check the structure and rebuild in composite, PVC or wood. Replace or resurface, honest advice. Free estimate.',
    h1: 'Deck replacement in Ottawa',
    eyebrow: 'Out with the old deck',
    lead: 'We remove the old deck, check what is underneath, and build a new one that is safe, low-maintenance and laid out the way you actually use your yard.',
    hero: X.whiteRailSide,
    keyword: 'deck replacement Ottawa', secondary: ['replace deck Ottawa', 'old deck removal and rebuild', 'wood to composite deck', 'deck rebuild Ottawa'],
    answer: 'Deck replacement means removing the old deck, checking the house wall and the ground underneath, and building a new deck, usually on new footings and a new frame, with composite, PVC or wood on top. If the frame and footings are still sound, resurfacing (new boards and railings on the existing structure) can cost less. We inspect first and tell you which one your deck needs. Removal and disposal are priced into our replacement quotes.',
    sections: [
      {
        id: 'decide', eyebrow: 'Replace or resurface?', h2: 'Signs your deck needs replacing',
        body: ['Surface wear can often be fixed. Structural problems usually mean rebuilding. This is how we read the most common signs.'],
        table: {
          head: ['What you see', 'What it usually means'],
          rows: [
            ['Soft or spongy boards', 'Rotting boards, and sometimes rotting joists under them. We check the frame before recommending new boards.'],
            ['Rot at posts or at the ledger', 'A structural problem. Usually a rebuild.'],
            ['Wobbly or loose railing', 'Sometimes just fasteners; often rot in the posts or the framing they are attached to.'],
            ['Footings that have heaved', 'Frost has moved them. New footings below the frost line, usually as part of a rebuild.'],
            ['Loose or sagging stairs', 'Often a stair rebuild, which can be done on its own if the deck is sound.'],
            ['Worn, splintered or faded surface only', 'A good candidate for resurfacing if the frame is solid.'],
          ],
          note: 'Not sure which one you have? Send photos with your estimate request and we will tell you what we see.',
        },
      },
      {
        id: 'process', eyebrow: 'What happens on site', h2: 'What a deck replacement includes',
        body: ['Every replacement is different, but most follow the same order. Removal and disposal are part of the quote, not a surprise at the end.'],
        bullets: [
          'Protect the site: access path, lawn, landscaping and the house wall.',
          'Remove and dispose of the old deck, stairs and railing.',
          'Inspect the house wall and the ledger area, and fix the flashing so water stays out.',
          'New footings below the frost line: helical piles (our preferred method) or concrete.',
          'New pressure-treated frame at the joist spacing your decking needs, with joist tape on top.',
          'New decking, railing, stairs and any lighting, skirting or privacy screens.',
          'Final cleanup and a walkthrough.',
        ],
        photo: X.build1, caption: 'Real Ottawa Deck Pro project: new deck framing in progress on a bungalow.',
      },
      {
        id: 'upgrade', eyebrow: 'Make it better, not just newer', h2: 'Upgrades worth making during a replacement',
        body: [
          'A replacement is the cheapest moment to change the layout, because the old deck is coming off anyway. Common changes we make:',
        ],
        bullets: [
          'Pressure-treated to composite or PVC, to stop the yearly staining and sealing.',
          'A new size or shape, such as a deeper deck for a dining table or a second level.',
          'Wraparound or wider stairs, often with low-voltage riser lights.',
          'Aluminum or glass railing in place of wood.',
          'Privacy screens, skirting with an access door, or under-deck drainage on a raised deck.',
        ],
        table: {
          head: ['Decking', 'Installed price per sq ft', 'Upkeep'],
          rows: [
            ['Pressure-treated', '{p:pt}', 'Regular cleaning, staining and sealing.'],
            ['Cedar', '{p:cedar}', 'Regular cleaning and finishing to keep its colour.'],
            ['Composite', '{p:composite}', 'Washing. No staining.'],
            ['PVC', '{p:pvc}', 'Washing. No staining.'],
          ],
          note: 'Installed ranges before tax, from the same pricing as our calculator. Railing, stairs and extras are priced on top.',
        },
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What deck replacement costs in Ottawa',
        body: [
          'A full replacement is priced like a new deck, by size and material, plus railing and stairs. For example, a 12x16 deck (192 sq ft) costs about {deck:192:pt} in pressure-treated wood or {deck:192:composite} in composite for the deck itself. Stairs are {p-steps} per step. Removal and disposal of the old deck are priced into the quote.',
          'Resurfacing costs less because the frame and footings stay, but the price depends on what we find. We price it after inspecting the structure, and we will tell you if the frame is not worth keeping.',
        ],
        table: {
          head: ['Cost driver', 'Why it moves the price'],
          rows: [
            ['Size and material', 'The biggest factor. Priced per sq ft.'],
            ['Height and stairs', 'Raised decks need more structure, guards and steps.'],
            ['Removal', 'Size, height and access of the old deck.'],
            ['Reusing the frame', 'Only if it is solid, level and at the spacing the new boards require, which often means adding joists.'],
            ['Upgrades', 'Railing type, lighting, skirting, privacy screens, drainage.'],
          ],
        },
      },
    ],
    calc: { material: 'composite', length: 16, width: 12, rail: 'aluminum', stairs: 'short', title: 'Price your new deck.', text: 'Enter the size of the deck you want, old or new layout, for a starting range. Removal and disposal are added in your detailed estimate.' },
    beforeAfter: ['ba-second-storey-rebuild', 'ba-stittsville-covered'],
    gallery: { eyebrow: 'Before and after', h2: 'Old decks we replaced', sub: 'Real before and after photos from Ottawa Deck Pro projects.', photos: [X.before1, X.after1, X.before2, X.after2] },
    reviews: ['Melanie MacKay', 'Erika Clarke', 'Elliott Hardy', 'Audene Gunter'],
    faqs: [
      ['Can new composite boards go on my old wood frame?', 'Sometimes. The frame must be solid, level and at the joist spacing composite requires, which often means adding joists. We inspect it before recommending resurfacing, and we will tell you if a new frame is the better investment.'],
      ['Is removal of the old deck included?', 'Yes. Removal and disposal are priced into our replacement quotes.'],
      ['Do I need a permit to replace my deck?', 'The permit rules apply to the new deck. In Ottawa, an attached deck more than 600 mm (24 in) above grade needs a permit, so most raised replacements do. We prepare the drawings and handle the permit.'],
      ['How long does a deck replacement take?', 'Removal is usually quick. Once permits and materials are ready, most standard decks take one to two weeks on site, and larger builds take longer.'],
      ['Can you replace just the stairs or the railing?', 'Yes, if the rest of the deck is sound. Railings can be replaced without replacing the deck, and stairs can be rebuilt on their own.'],
      ['Can you replace a deck in winter?', 'Often, yes. See [winter deck building in Ottawa](/post/winter-deck-building-ottawa) for what works in the cold months.'],
    ],
    related: [
      ['Elevated and second-storey decks', '/elevated-deck-ottawa', 'Rebuilding a raised deck safely.'],
      ['Picture-frame deck borders', '/picture-frame-deck-borders-ottawa', 'The best time to add a border is a rebuild.'],
      ['Deck skirting', '/deck-skirting-ottawa', 'Finish the new deck underneath.'],
      ['Multi-level decks', '/multi-level-deck-ottawa', 'Turn one old deck into two levels.'],
      ['Deck privacy screens', '/deck-privacy-screens-ottawa', 'Add privacy as part of the rebuild.'],
      ['Composite deck cost per sq ft', '/post/composite-deck-cost-per-square-foot-ottawa', 'What composite costs in Ottawa.'],
      ['From pressure-treated to composite in Almonte', '/post/transforming-almonte-backyards-from-old-pressure-treated-wood-to-stunning-low-maintenance-composite', 'An older guide to the switch.'],
      ['Deck repair in Kanata', '/deck-repair-kanata', 'Repairs when a full replacement is not needed.'],
      ['Staining', '/staining', 'Restore a wood deck that is still sound.'],
    ],
    sources: [OTTAWA_PERMITS],
    updated: '2026-11-29', schema: 'Service', serviceType: 'Deck replacement',
    estimateHeading: 'Replace your deck with confidence.', estimatePhoto: X.build2,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-004', path: '/deck-privacy-screens-ottawa', status: 'published', cluster: 'J Stairs, railings, privacy', template: 'Residential service',
    title: 'Deck Privacy Screens and Walls in Ottawa | Ottawa Deck Pro',
    desc: 'Deck privacy screens and walls in Ottawa, in aluminum and PVC: horizontal slats, solid panels and louvres, built into the deck frame. Check the rules, get a free estimate.',
    h1: 'Deck privacy screens in Ottawa',
    eyebrow: 'Privacy, built in',
    lead: 'Aluminum and PVC privacy walls built into the deck frame, where you actually sit, so you can use your deck without the neighbours, the street or the wind.',
    hero: X.screenBbq,
    keyword: 'deck privacy screen Ottawa', secondary: ['deck privacy wall', 'aluminum privacy screen', 'horizontal privacy screen deck', 'PVC privacy panels'],
    answer: 'A deck privacy screen is a solid or slatted wall built onto the deck to block sightlines from neighbours or the street, cut the wind, or hide a hot tub or utility area. We build them in aluminum and PVC, horizontal or vertical, as a full wall or as one or two panels where you sit. In Ottawa, zoning requires a 1.5 m opaque screen on some second-storey decks close to a side lot line, and free-standing screens near property lines fall under the Fence By-law, so we check your lot before design.',
    sections: [
      {
        id: 'where', eyebrow: 'Where privacy matters', h2: 'Where a privacy screen makes the biggest difference',
        body: ['A screen does not need to surround the deck. One well-placed panel often does more than a full enclosure.'],
        bullets: [
          'Townhouses and semis, where your deck sits a few feet from the neighbour’s.',
          'Raised decks that look straight into the yards next door.',
          'Hot tubs, where a screen on one or two sides makes the space feel private.',
          'The BBQ and dining side, to block wind and the view from the street.',
          'Utility areas: the AC unit, bins or a side door.',
        ],
        photo: X.screenClose, caption: 'Real Ottawa Deck Pro project: horizontal aluminum privacy screen and black railing on a composite deck.',
      },
      {
        id: 'options', eyebrow: 'Styles and materials', h2: 'Privacy screen options',
        body: ['We build privacy walls in aluminum and PVC. The right choice depends on the look of your deck, how much light and air you want through, and how exposed the spot is.'],
        table: {
          head: ['Option', 'Look', 'Good to know'],
          rows: [
            ['Horizontal aluminum slats', 'Clean, modern lines. Often black to match the railing.', 'Small gaps let some air and light through. Pairs well with black aluminum railing.'],
            ['Louvred aluminum screen', 'Angled blades that block the view but not all the light.', 'Good beside a covered porch or a dining area.'],
            ['Solid PVC panels', 'A full visual barrier with a smooth finish.', 'Blocks the most view and wind, so the posts and framing behind it matter more.'],
            ['Frosted glass railing', 'Keeps light and an open feel.', 'Partial privacy at sitting height. See our [railings](/railings).'],
            ['Privacy pergola', 'A pergola with slats or louvres on one side.', 'Adds shade overhead as well as screening. We build pergolas too.'],
          ],
        },
        photo: X.litScreenPorch, caption: 'Real Ottawa Deck Pro project: louvred privacy screen beside a covered upper porch on a two-level composite deck.',
      },
      {
        id: 'build', eyebrow: 'How it is built', h2: 'Why a screen has to be built into the deck',
        body: [
          'A privacy wall is a sail. Wind pushes on it, and on a raised deck that force goes into the posts and the deck frame. That is why we fasten screen posts to the framing with added blocking, not just to the deck boards, and why a solid panel needs more support than a slatted one.',
          'On a new deck we plan the screen into the framing from the start. On an existing deck we check that the framing can carry it before we quote.',
        ],
      },
      {
        id: 'rules', eyebrow: 'Rules in Ottawa', h2: 'Privacy screen rules in Ottawa',
        body: ['These are summarized from the sources listed at the bottom of this page. Your lot, zone and design decide what applies, so we confirm the rules for your property before we design.'],
        bullets: [
          'Fence By-law: on residential properties, fences are generally limited to 2.13 m (7 ft) in side and rear yards and 1 m in front yards, with some exemptions.',
          'Zoning: where a deck or balcony above the first floor is within 1.5 m of an exterior side wall or an interior side lot line of a residential lot, the zoning by-law requires a 1.5 m high opaque screen.',
          'Permits: a screen built on a deck is part of the deck. If the deck needs a permit, the screen goes on the drawings.',
        ],
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What a deck privacy screen costs',
        body: [
          'Privacy screens are priced per project, so we explain the cost drivers here instead of a range. We give you an exact price in your detailed estimate, alongside the deck, railing and stairs.',
        ],
        table: {
          head: ['Cost driver', 'Why it moves the price'],
          rows: [
            ['Length and height', 'The amount of wall, and how many posts it needs.'],
            ['Material', 'Aluminum or PVC, and the panel style.'],
            ['Solid or slatted', 'Solid panels catch more wind and need more support.'],
            ['New or existing deck', 'On an existing deck we may need to add blocking or posts.'],
            ['Colour and finish', 'Matching an existing railing or a custom colour.'],
          ],
        },
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Privacy screens we built', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.privacyDeck, X.privacyCorner, X.elevatedPrivacy, X.balcony, X.compositeGrill, X.frostedGlass] },
    reviews: ['lala tahir', 'Ahnaf Khan', 'Joey Eid'],
    faqs: [
      ['Do I need a permit for a deck privacy screen in Ottawa?', 'A screen built on a deck is part of the deck, so if the deck needs a permit, the screen goes on the drawings. Free-standing screens near property lines follow the Fence By-law height limits. We check the rules for your lot before design.'],
      ['How tall can a privacy screen be?', 'It depends on where it is and how the by-law measures it on your lot. The Fence By-law generally limits fences to 2.13 m (7 ft) in side and rear yards. On a raised deck, zoning may also require a screen. We confirm the limits for your property.'],
      ['Aluminum or PVC: which is better for a privacy wall?', 'Both are low-maintenance and do not need staining. Aluminum suits slatted and louvred designs and matches aluminum railing. PVC suits solid panels and a smooth, full barrier. We show you both at the consultation.'],
      ['Can you add a privacy screen to my existing deck?', 'Usually, if the framing can carry it. Screens are fastened to the deck frame with added blocking, so we check the structure first and include any reinforcement in the quote.'],
      ['Will a solid screen hold up to the wind?', 'Yes, when it is designed for it. Solid panels catch more wind than slats, so they need stronger posts and attachment to the frame. We size the support to the panel and the exposure.'],
    ],
    related: [
      ['Elevated and second-storey decks', '/elevated-deck-ottawa', 'Raised decks that face neighbours.'],
      ['Railings', '/railings', 'Aluminum and glass railings to match your screen.'],
      ['Deck replacement', '/deck-replacement-ottawa', 'Add privacy as part of a rebuild.'],
      ['Glass vs aluminum railing', '/post/glass-vs-aluminum-railing-ottawa', 'Which railing suits your deck.'],
      ['Fences', '/fences', 'PVC and iron fences around the yard.'],
      ['Backyard makeovers', '/backyard-makeover', 'Deck, privacy and landscaping together.'],
    ],
    sources: [FENCE_BYLAW, ZONING_65, OTTAWA_PERMITS],
    updated: '2026-11-29', schema: 'Service', serviceType: 'Deck privacy screen installation',
    estimateHeading: 'Get the privacy you want.', estimatePhoto: X.raisedScreen,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-005', path: '/16x20-deck-cost-ottawa', status: 'published', cluster: 'B Dimensions', template: 'Dimension pricing',
    title: '16x20 Deck Cost in Ottawa (320 sq ft) | 2026 Prices | Ottawa Deck Pro',
    desc: 'What a 16x20 deck costs in Ottawa in 2026: installed prices by material, railing for both layouts, stairs, sample budgets and what fits on 320 sq ft.',
    h1: '16x20 deck cost in Ottawa',
    eyebrow: 'Pricing and planning guide',
    lead: 'A 16x20 deck is 320 sq ft: room for a dining table for six and a lounge set. Here is what it costs in Ottawa, by material, with railing, stairs and layouts.',
    hero: X.blackRailCorner,
    keyword: '16x20 deck cost', secondary: ['16x20 deck cost Ottawa', '16x20 composite deck cost', '320 sq ft deck cost', '20x16 deck price'],
    answer: 'A 16x20 deck is 320 sq ft. In Ottawa it costs about {deck:320:pt} in pressure-treated wood, {deck:320:cedar} in cedar, {deck:320:composite} in composite and {deck:320:pvc} in PVC, installed and before tax. Railing and stairs are extra: about 48 to 52 ft of aluminum railing adds roughly {rail:48:aluminum} to {rail:52:aluminum}, and stairs are {p-steps} per step.',
    sections: [
      {
        id: 'material', eyebrow: 'By material', h2: '16x20 deck cost by material',
        body: ['These are installed ranges for the deck itself (framing, decking and labour), before tax. They come from the same pricing as our calculator. Footings are not included: they usually add about $2,000 to $4,000 per deck, more on a very large deck, and we confirm them after the site visit.'],
        table: {
          head: ['Material', 'Per sq ft', '16x20 deck (320 sq ft)'],
          rows: [
            ['Pressure-treated', '{p:pt}', '{deck:320:pt}'],
            ['Cedar', '{p:cedar}', '{deck:320:cedar}'],
            ['Composite', '{p:composite}', '{deck:320:composite}'],
            ['PVC', '{p:pvc}', '{deck:320:pvc}'],
          ],
          note: 'Footings, railing, stairs and extras such as lighting, skirting or privacy screens are priced on top.',
        },
      },
      {
        id: 'railing', eyebrow: 'Railing', h2: 'How much railing a 16x20 deck needs',
        body: [
          'A raised deck attached to the house has three open sides, and which side touches the house changes the total. Both layouts below leave a 4 ft opening for stairs. A deck under 600 mm (24 in) above the ground does not need a guard by code, so a low 16x20 deck can skip railing entirely.',
        ],
        table: {
          head: ['Railing', 'Per linear ft', '20 ft side on the house (48 ft)', '16 ft side on the house (52 ft)'],
          rows: [
            ['Wood', '{r:wood}', '{rail:48:wood}', '{rail:52:wood}'],
            ['Aluminum', '{r:aluminum}', '{rail:48:aluminum}', '{rail:52:aluminum}'],
            ['Glass', '{r:glass}', '{rail:48:glass}', '{rail:52:glass}'],
          ],
          note: '20 ft side on the house: 16 + 20 + 16 = 52 ft, less a 4 ft stair opening. 16 ft side on the house: 20 + 16 + 20 = 56 ft, less 4 ft.',
        },
      },
      {
        id: 'budgets', eyebrow: 'Sample budgets', h2: 'Three sample 16x20 budgets',
        body: ['Illustrative combinations computed from our pricing, not past project budgets. Each one has the 20 ft side against the house (48 ft of railing).'],
        table: {
          head: ['Combination', 'Deck', 'Railing', 'Stairs', 'Total'],
          rows: [
            ['Pressure-treated, wood railing, 3 steps', '{deck:320:pt}', '{rail:48:wood}', '{steps:3}', '{sum:320:pt:48:wood:3}'],
            ['Composite, aluminum railing, 3 steps', '{deck:320:composite}', '{rail:48:aluminum}', '{steps:3}', '{sum:320:composite:48:aluminum:3}'],
            ['PVC, glass railing, 6 steps', '{deck:320:pvc}', '{rail:48:glass}', '{steps:6}', '{sum:320:pvc:48:glass:6}'],
          ],
          note: 'Installed, before tax. Final pricing depends on measurements, height, site conditions and the details you choose.',
        },
      },
      {
        id: 'layout', eyebrow: 'What fits', h2: 'What fits on a 16x20 deck',
        body: [
          'At 320 sq ft, a 16x20 deck is large enough for two real zones. A dining table for six needs roughly a 12x12 ft area on its own, including room to pull chairs out, so plan the rest of the deck around it.',
        ],
        bullets: [
          'Dining plus lounge: split the 20 ft length into a dining zone near the door and a lounge zone at the far end, about 10 ft each.',
          'Dining plus BBQ: a 12x16 dining area and a 4 ft wide strip along one side for the BBQ and a prep table.',
          'Hot tub corner: a hot tub takes roughly an 8x8 ft corner. It is heavy, so it needs a structure designed for it. See our [hot tub deck guide](/post/deck-with-hot-tub-ottawa).',
          'Walkways: keep about 3 ft clear from the door to the stairs so nobody walks through the dining area.',
        ],
        photo: X.compositeLounge, caption: 'Real Ottawa Deck Pro project: ground-level composite deck with lounge furniture (size differs).',
      },
      {
        id: 'orientation', eyebrow: 'Layout choice', h2: '16x20 or 20x16: which way should it face?',
        body: [
          'With the 20 ft side against the house, you get more width along the back wall, a shallower 16 ft depth and a little less railing. With the 16 ft side on the house, the deck reaches 20 ft into the yard, which can suit a narrow lot or a deck that steps down toward a view.',
          'A 16 ft depth is usually framed with one or more beams under the joists, so it needs more footings than a shallow deck. We set them below the frost line, with helical piles (our preferred method) or concrete.',
        ],
      },
      {
        id: 'compare', eyebrow: 'Other sizes', h2: 'Is 16x20 the right size?',
        body: [
          'If 320 sq ft feels like more than you need, a [14x20 deck](/post/14x20-deck-cost-ottawa) (280 sq ft) keeps the same width with less depth. A [12x24 deck](/post/12x24-deck-cost-ottawa) (288 sq ft) is long and shallow, good along a wide house. If you want more room for a large table and a sectional, look at a [20x20 deck](/post/20x20-deck-cost-ottawa) (400 sq ft).',
        ],
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Decks we built in Ottawa', sub: 'Real Ottawa Deck Pro projects, shown as examples of our work. Sizes vary; none is labelled as 16x20 unless it is one.', photos: [X.groundComposite, X.ptLarge, X.octagon, X.smallComposite, X.whiteRailRaised, X.fenceDeck] },
    calc: { material: 'composite', length: 20, width: 16, rail: 'aluminum', stairs: 'short', title: 'Your 16x20 deck, priced.', text: 'The calculator is set to 20 x 16 ft in composite with aluminum railing. Change the material, railing or stairs to compare options in seconds.' },
    reviews: ['Alix Basa', 'cassius miron', 'Monalize Maaz'],
    faqs: [
      ['How much does a 16x20 composite deck cost in Ottawa?', 'About {deck:320:composite} for the deck itself, installed and before tax. With 48 ft of aluminum railing and 3 steps, a typical total is about {sum:320:composite:48:aluminum:3}.'],
      ['Is a 16x20 deck big enough for a dining table and a lounge set?', 'Yes. A table for six needs roughly 12x12 ft, which leaves room for a small lounge set or a BBQ area on a 16x20 deck.'],
      ['Does a 16x20 deck need a permit in Ottawa?', 'It depends on height, not just size. An attached deck more than 600 mm (24 in) above grade needs a permit. A freestanding deck needs one if it is over 10 m² (about 108 sq ft) and more than 600 mm high, which a 16x20 deck would be if raised. We prepare the drawings and handle the permit.'],
      ['How long does it take to build a 16x20 deck?', 'Once permits and materials are ready, most standard decks take one to two weeks on site. Height, stairs and extras can add time.'],
      ['Is a bigger deck cheaper per square foot?', 'Usually a little. Fixed costs like setup, permits and stairs are spread over more area, so the price per square foot can drop slightly as the deck gets bigger, even though the total goes up.'],
    ],
    related: [
      ['14x20 deck cost', '/post/14x20-deck-cost-ottawa', 'A slightly smaller option.'],
      ['20x20 deck cost', '/post/20x20-deck-cost-ottawa', 'A larger option.'],
      ['12x24 deck cost', '/post/12x24-deck-cost-ottawa', 'Long and shallow.'],
      ['Composite deck cost per sq ft', '/post/composite-deck-cost-per-square-foot-ottawa', 'What drives composite pricing.'],
      ['Aluminum railing cost', '/post/aluminum-railing-cost-ottawa', 'Railing prices in detail.'],
      ['Multi-level decks', '/multi-level-deck-ottawa', 'Split 320 sq ft into two levels.'],
      ['Decks', '/decks', 'Materials and the full calculator.'],
    ],
    sources: [OTTAWA_PERMITS, OBC],
    updated: '2026-11-29', schema: 'Article',
    estimateHeading: 'Get your 16x20 deck priced exactly.', estimatePhoto: X.greyWater,
  },
  /* ============================ BATCH 2 ============================ */
  {
    id: 'SEO-006', path: '/walkout-basement-deck-ottawa', status: 'published', cluster: 'A General construction', template: 'Residential service',
    title: 'Walkout Basement Decks in Ottawa | Upper Deck and Patio Below',
    desc: 'Decks for Ottawa homes with a walkout basement: an upper deck off the main floor, a dry, usable space below and stairs that connect both. Get your free estimate.',
    h1: 'Walkout basement decks in Ottawa',
    eyebrow: 'Two levels of outdoor space',
    lead: 'An upper deck off the kitchen and a usable space below it, designed together so the stairs, the columns and the dry area underneath all work as one.',
    hero: X.aerialDeck,
    keyword: 'walkout basement deck Ottawa', secondary: ['deck over walkout basement', 'deck above walkout patio', 'walkout deck design', 'under deck patio Ottawa'],
    answer: 'A walkout basement deck is a raised deck off the main floor of a home whose basement opens at yard level. The deck sits a full storey up, so it needs a permit, guards and a long stair run, and it creates a covered space at the basement door. The best designs plan both levels at once: where the columns land, how the stairs come down, and whether the space below stays dry with an under-deck drainage system such as Trex RainEscape.',
    sections: [
      {
        id: 'why', eyebrow: 'Why walkouts are different', h2: 'Two spaces, one structure',
        body: [
          'On a walkout lot the main floor is roughly a storey above the yard. A deck at that height is really two projects: the upper deck you walk out onto from the kitchen, and the area under it at the basement door. Planned separately, you end up with columns in the wrong place and a dark, dripping space below. Planned together, you get two outdoor rooms.',
        ],
        bullets: [
          'Upper deck: dining and lounging off the main floor, with a view of the yard.',
          'Lower level: a covered patio, a ground-level deck, a hot tub pad or storage.',
          'Stairs: a run that connects both levels without cutting the yard in half.',
        ],
        photo: X.loungeBalcony, caption: 'Real Ottawa Deck Pro project: composite deck lounge area with full skirting beneath a glass-railed balcony.',
      },
      {
        id: 'below', eyebrow: 'The lower level', h2: 'What to do with the space under the deck',
        body: ['The area under a walkout deck is covered, shaded and right at the basement door. These are the most common ways we finish it.'],
        table: {
          head: ['Option', 'What it involves', 'Good to know'],
          rows: [
            ['Dry covered patio', 'Under-deck drainage between the joists so rain is carried away from the space below.', 'We install Trex RainEscape and have done many. It has to go in before the decking.'],
            ['Ground-level deck below', 'A low composite or wood deck under and beyond the upper deck.', 'Often no guard needed if it stays under 600 mm above grade.'],
            ['Enclosed storage', 'Composite skirting with a matching door around the posts.', 'Leave airflow so the framing can dry.'],
            ['Lighting', 'Low-voltage, plug-in lights on the posts, stairs and under the deck.', 'Plan it with the framing so the wiring is hidden.'],
          ],
        },
        photo: X.elevatedPrivacy, caption: 'Real Ottawa Deck Pro project: elevated composite deck with black aluminum privacy screens above an interlock patio.',
      },
      {
        id: 'design', eyebrow: 'Design choices', h2: 'Getting the upper deck right',
        body: [
          'Because the upper deck is a storey up, a few decisions matter more than on a low deck.',
        ],
        bullets: [
          'Column layout: fewer, well-placed posts keep the space below open. The beam layout is shown on the permit drawings.',
          'Stair route: a straight run along the house, a run that turns at a landing, or stairs that drop onto the lower deck first.',
          'Guards: required above 600 mm. For a house deck more than 1.8 m above grade, the guard must be at least 1,070 mm (about 42 in) high. Glass keeps the view; aluminum pickets cost less.',
          'Privacy: walkout decks often look straight into the neighbours’ yards. See [deck privacy screens](/deck-privacy-screens-ottawa).',
          'Footings: set below the frost line, with helical piles (our preferred method) or concrete.',
        ],
        photo: X.twoLevelWhite, caption: 'Real Ottawa Deck Pro project: grey composite ground-level deck with a raised deck and white aluminum railing above.',
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What a walkout basement deck costs',
        body: [
          'The upper deck is priced like any deck by size and material: about {p:pt} per sq ft in pressure-treated wood, {p:composite} in composite and {p:pvc} in PVC, installed and before tax. Railing runs {r:aluminum} per linear ft for aluminum and {r:glass} for glass.',
          'A walkout adds a full stair run ({p-steps} per step, and a storey usually takes 14 to 16 steps), taller posts, guards and the permit. Footings are extra, usually about $2,000 to $4,000 per deck. The lower level, drainage and skirting are priced separately at the site visit.',
        ],
        table: {
          head: ['Cost driver', 'Why it moves the price'],
          rows: [
            ['Upper deck size and material', 'The biggest factor, priced per sq ft.'],
            ['Stairs', '{p-steps} per step; about {steps:14} for 14 steps.'],
            ['Guards', 'Aluminum or glass, priced per linear ft.'],
            ['Under-deck drainage', 'Optional, planned before the decking goes on.'],
            ['Lower deck or patio', 'Priced as its own deck or surface.'],
            ['Footings', 'Usually about $2,000 to $4,000 per deck.'],
          ],
        },
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Raised decks with space below', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.elevatedScreen, X.ptBalcony, X.greyStairs, X.secondStoreyGlass, X.raisedStorage, X.hazeldean] },
    calc: { material: 'composite', length: 16, width: 12, rail: 'glass', stairs: 'flight', title: 'Price the upper deck.', text: 'Set the size, material and railing for a starting range. The full-flight option is a typical allowance; a storey-high run is priced per step at the site visit.' },
    beforeAfter: ['ba-second-storey-rebuild'],
    reviews: ['Joey Eid', 'Qamar Sami', 'Rabih Serghani'],
    faqs: [
      ['Do I need a permit for a deck above a walkout basement?', 'Yes, in almost every case. The City of Ottawa requires a permit when a deck attached to the house is more than 600 mm (24 in) above grade. We prepare the drawings and handle submission and inspections.'],
      ['Can the area under my walkout deck stay dry?', 'Yes. We install Trex RainEscape, an under-deck drainage system that carries water away under the decking, so the space below can be a dry covered patio. It has to be installed during the build.'],
      ['How high does the railing need to be on a walkout deck?', 'For a house deck more than 1.8 m (about 6 ft) above grade, at least 1,070 mm (about 42 in). Most walkout decks are in that range.'],
      ['Can I put a hot tub under or beside a walkout deck?', 'Often, on a pad or a low deck at the lower level. A hot tub is heavy, so the structure under it has to be designed for its weight. See our [hot tub deck guide](/post/deck-with-hot-tub-ottawa).'],
      ['How many stairs does a walkout deck need?', 'Each step rises roughly 7 to 8 inches, so a deck a full storey up usually needs 14 to 16 steps, often with a landing.'],
    ],
    related: [
      ['Elevated and second-storey decks', '/elevated-deck-ottawa', 'Structure, guards and permits for raised decks.'],
      ['Multi-level decks', '/multi-level-deck-ottawa', 'Step down to the yard in stages.'],
      ['Custom deck stairs', '/custom-deck-stairs-ottawa', 'Stair layouts, landings and lighting.'],
      ['Deck privacy screens', '/deck-privacy-screens-ottawa', 'Block the view into the neighbours’ yards.'],
      ['Deck skirting', '/deck-skirting-ottawa', 'Close in or store under the deck.'],
      ['Do I need a deck permit in Ottawa?', '/post/deck-permit-ottawa', 'The permit rules in plain language.'],
    ],
    sources: [OTTAWA_PERMITS, OBC],
    updated: '2026-11-29', schema: 'Service', serviceType: 'Walkout basement deck construction',
    estimateHeading: 'Plan both levels with us.', estimatePhoto: X.evening,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-007', path: '/deck-skirting-ottawa', status: 'published', cluster: 'J Stairs, railings, privacy', template: 'Residential service',
    title: 'Deck Skirting in Ottawa | Composite, PVC and Wood | Ottawa Deck Pro',
    desc: 'Deck skirting in Ottawa: composite, PVC and wood skirting that closes in a raised deck, keeps animals out and can include a storage door. Free estimate.',
    h1: 'Deck skirting in Ottawa',
    eyebrow: 'The finishing touch',
    lead: 'Composite, PVC or wood skirting that closes in the space under your deck, matches the boards above and can hide a storage area behind a door.',
    hero: X.raisedScreen,
    keyword: 'deck skirting Ottawa', secondary: ['composite deck skirting', 'PVC deck skirting', 'under deck enclosure', 'deck skirting with door'],
    answer: 'Deck skirting closes in the open space between a raised deck and the ground. It makes the deck look finished, keeps animals and leaves out, and can turn the space underneath into storage with an access door. We install composite, PVC and wood skirting, usually matched to the decking or fascia. Good skirting leaves room for air to move, so the frame underneath can dry.',
    sections: [
      {
        id: 'why', eyebrow: 'Why skirt a deck', h2: 'What skirting does for a deck',
        body: ['An open deck shows posts, footings, dirt and whatever ends up underneath. Skirting hides all of it.'],
        bullets: [
          'A finished look that ties the deck to the house and the yard.',
          'Keeps out animals, leaves and blowing snow.',
          'Turns the space underneath into storage, with a matching door.',
          'Hides low-voltage lighting wiring and the underside of stairs.',
        ],
        photo: X.whiteRailRaised, caption: 'Real Ottawa Deck Pro project: raised composite deck with vertical composite skirting and white aluminum railing.',
      },
      {
        id: 'options', eyebrow: 'Materials and styles', h2: 'Deck skirting options',
        body: ['We match the skirting to the deck so it reads as one piece. These are the options we install.'],
        table: {
          head: ['Skirting', 'Look', 'Good to know'],
          rows: [
            ['Composite boards', 'Horizontal or vertical boards that match the decking or fascia.', 'No staining. The most common choice on composite decks.'],
            ['PVC', 'Smooth boards or panels, light and moisture resistant.', 'No staining. Suits PVC decks and wet areas.'],
            ['Pressure-treated or cedar', 'Boards, slats or a lattice look in wood.', 'Lowest upfront cost; needs staining like the deck.'],
            ['Access door', 'A hinged section in the same material as the skirting.', 'Turns the space underneath into storage.'],
          ],
        },
        photo: X.underStorage, caption: 'Real Ottawa Deck Pro project: under-deck storage enclosure finished in composite skirting with a matching door.',
      },
      {
        id: 'airflow', eyebrow: 'Done right', h2: 'Skirting has to let the deck breathe',
        body: [
          'A fully sealed skirt traps moisture under the deck, and a wet frame does not last. We leave gaps or a ventilated detail so air can move, and we keep the skirting clear of the ground so it does not wick water or get pushed by frost.',
          'On a new deck, we plan the skirting with the framing so there is something solid to fasten it to. On an existing deck, we check the frame first and add blocking where needed.',
        ],
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What deck skirting costs',
        body: ['Skirting is priced per project, so we explain the cost drivers here instead of a range. Your detailed estimate shows it as its own line.'],
        table: {
          head: ['Cost driver', 'Why it moves the price'],
          rows: [
            ['Perimeter and height', 'How much skirting the deck needs.'],
            ['Material', 'Composite, PVC or wood.'],
            ['Pattern', 'Horizontal, vertical or a custom pattern.'],
            ['Access doors', 'Each door adds framing and hardware.'],
            ['New or existing deck', 'An existing deck may need added blocking.'],
          ],
        },
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Skirting we installed', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.greyRaised, X.glassGrey, X.whiteRailSide, X.smallComposite, X.raisedStorage, X.storeyEnclosure] },
    reviews: ['Alix Basa', 'jaydentkk', 'Jayms Sabri'],
    faqs: [
      ['Do I need skirting on my deck?', 'It is optional. Skirting gives a raised deck a finished look and keeps animals out, but it must leave room for air so the frame can dry.'],
      ['Composite or wood skirting?', 'Composite matches a composite deck and never needs staining. Wood costs less upfront and suits a wood deck, but needs the same staining as the deck.'],
      ['Can you add a door for storage under the deck?', 'Yes. We build access doors in the same material as the skirting, so the space underneath becomes storage.'],
      ['Can you add skirting to my existing deck?', 'Usually. We check the frame first and add blocking where the skirting needs something solid to fasten to.'],
      ['Will skirting trap moisture under my deck?', 'Not if it is built right. We leave ventilation and keep the skirting off the ground so the frame can dry.'],
    ],
    related: [
      ['Walkout basement decks', '/walkout-basement-deck-ottawa', 'Use the space under a raised deck.'],
      ['Elevated and second-storey decks', '/elevated-deck-ottawa', 'Raised decks that benefit most from skirting.'],
      ['Deck privacy screens', '/deck-privacy-screens-ottawa', 'Privacy walls to match your skirting.'],
      ['Picture-frame deck borders', '/picture-frame-deck-borders-ottawa', 'Finish the edges of the deck.'],
      ['Decks', '/decks', 'Materials and the deck cost calculator.'],
    ],
    updated: '2026-11-29', schema: 'Service', serviceType: 'Deck skirting installation',
    estimateHeading: 'Finish your deck properly.', estimatePhoto: X.blackRailCorner,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-008', path: '/luxury-deck-ottawa', status: 'published', cluster: 'A General construction', template: 'Residential service',
    title: 'Luxury Deck Construction in Ottawa | Ottawa Deck Pro',
    desc: 'Luxury decks in Ottawa: premium composite and PVC, glass railings, picture-frame borders, lit stairs and full backyard designs, planned in 3D. Free estimate.',
    h1: 'Luxury deck construction in Ottawa',
    eyebrow: 'Premium outdoor living',
    lead: 'Premium boards, glass railings, lit stairs and custom details, designed in 3D first and built by our own crew, for backyards that deserve more than a standard deck.',
    hero: X.hero,
    keyword: 'luxury deck Ottawa', secondary: ['premium deck builder Ottawa', 'high end deck Ottawa', 'luxury composite deck', 'custom luxury deck'],
    answer: 'A luxury deck is a custom deck where the details are part of the design: premium composite or PVC boards, picture-frame borders, glass or black aluminum railings, lit stairs, built-in features and often more than one level or zone. Most of the projects in this range are planned as a whole backyard, not a single platform. We design them in 3D first, so you see every detail before construction starts.',
    sections: [
      {
        id: 'what', eyebrow: 'What sets it apart', h2: 'What makes a deck feel high end',
        body: ['Size alone does not make a deck feel premium. Details do, and most of them are decided at the design stage.'],
        bullets: [
          'Premium decking: capped composite or PVC from the brands we install, including Trex, TimberTech, Fiberon, Deckorators and Clubhouse.',
          'Picture-frame borders and inlays that hide cut ends and outline each area.',
          'Glass or black aluminum railings that keep the view open.',
          'Wide, lit stairs, including waterfall and wraparound stairs, with low-voltage riser lights.',
          'Curved PVC edges and curved stairs, bent on site with a heat-bending machine.',
          'Privacy walls, skirting and under-deck drainage that make the whole structure feel finished.',
        ],
        photo: X.loungeBalcony, caption: 'Real Ottawa Deck Pro project: composite deck lounge area with full skirting beneath a glass-railed balcony.',
      },
      {
        id: 'zones', eyebrow: 'Plan the whole yard', h2: 'Design around how you live outside',
        body: [
          'Premium projects usually combine several zones: dining near the kitchen, a lounge, a hot tub, a covered area and the path down to the yard. We also build roofs over decks, pergolas, screened porches and three-season rooms, so a covered zone can be part of the same plan.',
        ],
        table: {
          head: ['Zone', 'What it usually needs'],
          rows: [
            ['Dining', 'About a 12x12 ft area for a table for six, close to the kitchen door.'],
            ['Lounge', 'A sectional or chairs, often a step down or on its own level.'],
            ['Hot tub', 'A structure designed for its weight, privacy and a dry path from the house.'],
            ['Covered area', 'A roof, pergola or screened porch, planned into the framing.'],
            ['Stairs and paths', 'Wide, lit steps that feel like part of the design.'],
          ],
        },
        photo: X.litScreenPorch, caption: 'Real Ottawa Deck Pro project: two-level composite deck with lit stairs, louvred privacy screen and a covered upper porch.',
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What a luxury deck costs in Ottawa',
        body: [
          'Premium decks start with premium materials: about {p:composite} per sq ft for composite and {p:pvc} for PVC, installed and before tax, with glass railing at {r:glass} per linear ft and stairs at {p-steps} per step. Footings are extra, usually about $2,000 to $4,000 per deck.',
          'Two illustrative examples, computed from our pricing and not past project budgets: a 400 sq ft composite deck with 60 ft of aluminum railing and 8 steps comes to about {sum:400:composite:60:aluminum:8}. The same deck in PVC with glass railing comes to about {sum:400:pvc:60:glass:8}. Borders, lighting, privacy walls, roofs and other features are priced on top.',
        ],
        table: {
          head: ['Feature', 'How it is priced'],
          rows: [
            ['Composite or PVC decking', 'Per sq ft: {p:composite} composite, {p:pvc} PVC.'],
            ['Glass or aluminum railing', 'Per linear ft: {r:aluminum} aluminum, {r:glass} glass.'],
            ['Stairs', '{p-steps} per step, by material and style.'],
            ['Footings', 'Usually about $2,000 to $4,000 per deck.'],
            ['Borders, curves, lighting, privacy, skirting, roofs', 'Priced in your detailed estimate.'],
          ],
        },
      },
      {
        id: 'design', eyebrow: 'See it first', h2: 'Every detail in 3D before we build',
        body: [
          'A premium deck has too many decisions to make from a sketch. After the complimentary on-site consultation you get a detailed estimate, a custom 2D layout and realistic 3D renderings. Below is a real project: the 3D design the client approved, and the deck our crew built from it.',
        ],
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Premium decks we built', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.aerialDeck, X.glassGrey, X.riserLights, X.secondStoreyGlass, X.frameStairs, X.treetopDeck] },
    designVsBuilt: true,
    calc: { material: 'pvc', length: 20, width: 20, rail: 'glass', stairs: 'short', title: 'Price a premium deck.', text: 'Set to a 20 x 20 ft PVC deck with glass railing. Change the size or materials to compare. Borders, lighting and other features are added in your detailed estimate.' },
    reviews: ['henry shikongo', 'Ali Lew', 'Peter'],
    faqs: [
      ['How much does a luxury deck cost in Ottawa?', 'It depends on size, materials and features. As an illustration, a 400 sq ft PVC deck with 60 ft of glass railing and 8 steps comes to about {sum:400:pvc:60:glass:8} before footings and extras. Your detailed estimate prices every feature.'],
      ['Which decking brands do you install?', 'We install Trex, TimberTech, Fiberon, Deckorators, Regal, Fortress, Envision and Clubhouse, and we can work with other brands too. We show you samples side by side at the consultation.'],
      ['Can you build a roof or pergola over the deck?', 'Yes. We build roofs over decks, pergolas, screened porches and three-season rooms, and plan them into the framing.'],
      ['Do you build curved decks?', 'Yes. We bend PVC decking on site with a heat-bending machine for curved edges, and we build curved stairs.'],
      ['Can I see the design before you build?', 'Yes. Our complimentary design consultation includes a detailed estimate, a 2D layout and realistic 3D renderings.'],
    ],
    related: [
      ['Picture-frame deck borders', '/picture-frame-deck-borders-ottawa', 'The detail that makes a deck look finished.'],
      ['Custom deck stairs', '/custom-deck-stairs-ottawa', 'Wide, lit and waterfall stairs.'],
      ['Multi-level decks', '/multi-level-deck-ottawa', 'Separate zones on different levels.'],
      ['Deck privacy screens', '/deck-privacy-screens-ottawa', 'Aluminum and PVC privacy walls.'],
      ['Glass vs aluminum railing', '/post/glass-vs-aluminum-railing-ottawa', 'Which railing suits your deck.'],
      ['Backyard makeovers', '/backyard-makeover', 'The whole yard, designed together.'],
    ],
    updated: '2026-11-29', schema: 'Service', serviceType: 'Luxury deck construction',
    estimateHeading: 'Design your premium deck.', estimatePhoto: X.greyWater,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-009', path: '/picture-frame-deck-borders-ottawa', status: 'published', cluster: 'D Premium', template: 'Premium design',
    title: 'Picture-Frame Deck Borders in Ottawa | Ottawa Deck Pro',
    desc: 'Picture-frame deck borders in Ottawa: a border of boards around the edge that hides cut ends, frames each area and makes composite and PVC decks look custom.',
    h1: 'Picture-frame deck borders in Ottawa',
    eyebrow: 'The detail people notice',
    lead: 'A border of boards around the edge of the deck that hides cut ends, outlines each area and gives composite and PVC decks a custom, finished look.',
    hero: X.frameStairs,
    keyword: 'picture frame deck Ottawa', secondary: ['picture frame decking', 'deck border boards', 'contrasting deck border', 'deck inlay'],
    answer: 'Picture framing is a border of boards around the edge of a deck, running the other way to the main field of boards. It hides the cut ends of the decking, gives the edge a clean, finished line and can be done in the same colour or a contrasting one. It takes extra framing underneath and more cutting, so it costs more than a plain edge, but it is one of the details that makes a deck look custom.',
    sections: [
      {
        id: 'what', eyebrow: 'How it works', h2: 'What a picture-frame border is',
        body: [
          'On a plain deck, the boards run to the edge and are cut off, so you see the board ends. With a picture frame, one or two boards run around the perimeter and the field boards stop inside them. The same idea works on stairs, around a hot tub, at a change of level or as an inlay in the middle of the deck.',
        ],
        bullets: [
          'Same colour: a quiet, tailored edge.',
          'Contrasting colour: a darker or lighter border that outlines the deck.',
          'Double border: two rows for a wider frame on large decks.',
          'Inlays: a border or pattern inside the field, such as a diamond or a band between zones.',
        ],
        photo: X.pictureFrame, caption: 'Real Ottawa Deck Pro project: composite deck boards with a contrasting picture-frame inlay.',
      },
      {
        id: 'build', eyebrow: 'What goes into it', h2: 'Why a border needs extra framing',
        body: [
          'Every board end needs something solid to fasten to. Where the border turns or meets the field, we add blocking in the frame so each board is supported and the joints stay tight. That framing is planned on the drawings before the decking goes on, which is why borders are easiest on a new deck or a full replacement.',
          'Corners are mitred or butted cleanly, and on stairs the border boards wrap the tread edges so the stair matches the deck.',
        ],
      },
      {
        id: 'where', eyebrow: 'Where to use it', h2: 'Where borders make the biggest difference',
        table: {
          head: ['Where', 'Why it works'],
          rows: [
            ['Deck perimeter', 'Hides board ends and gives the whole deck a clean outline.'],
            ['Stairs', 'Border boards on the tread edges tie the stairs to the deck.'],
            ['Between zones', 'A band separates dining from lounging without a level change.'],
            ['Around a hot tub or feature', 'Frames the opening and finishes the cut edges.'],
            ['Level changes', 'Outlines each level on a multi-level deck.'],
          ],
        },
        body: [],
        photo: X.brownStairs, caption: 'Real Ottawa Deck Pro project: brown composite deck stairs with mitred corners and step lights.',
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What a picture-frame border adds to the cost',
        body: [
          'The deck itself is priced per sq ft: about {p:composite} for composite and {p:pvc} for PVC, installed and before tax. A border adds framing, extra cuts and labour, so it is priced on top in your detailed estimate. The cost depends mostly on the length of the border, single or double rows, the number of corners and any inlays.',
        ],
        table: {
          head: ['Cost driver', 'Why it moves the price'],
          rows: [
            ['Border length', 'The perimeter, plus any bands or inlays.'],
            ['Single or double row', 'A double border doubles the cutting and blocking.'],
            ['Corners and angles', 'Each mitre takes time to cut and fit.'],
            ['Inlays and patterns', 'Diamonds and bands need the most framing.'],
          ],
        },
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Borders and inlays we built', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.multiLevel, X.afterCovered, X.wrapStairs, X.litStairs, X.twoLevel, X.stairDetail] },
    calc: { material: 'composite', length: 16, width: 14, rail: 'aluminum', stairs: 'short', title: 'Price the deck first.', text: 'Get a starting range for the deck itself. The border is added in your detailed estimate, based on its length and pattern.' },
    reviews: ['Steph Grace', 'hanan atwy', 'xiaomike'],
    faqs: [
      ['What is picture framing on a deck?', 'A border of boards around the edge, running the other way to the main boards. It hides cut ends and gives a finished, premium look.'],
      ['Does a picture-frame border cost more?', 'Yes, because it needs extra framing, more cuts and more labour. It is priced on top of the deck in your detailed estimate.'],
      ['Can I add a border to my existing deck?', 'Usually only when the boards are being replaced, because the border needs blocking in the frame underneath. A resurfacing or a full replacement is the right time.'],
      ['Should the border match or contrast?', 'Both work. A matching border is subtle; a contrasting border outlines the deck. We show samples side by side at the consultation.'],
      ['Can you do borders on PVC and wood too?', 'Yes. Borders work on composite, PVC and wood. They are most common on composite and PVC.'],
    ],
    related: [
      ['Luxury deck construction', '/luxury-deck-ottawa', 'Premium details, planned together.'],
      ['Custom deck stairs', '/custom-deck-stairs-ottawa', 'Stairs that match the border.'],
      ['Multi-level decks', '/multi-level-deck-ottawa', 'Borders that outline each level.'],
      ['Deck replacement', '/deck-replacement-ottawa', 'The best time to add a border.'],
      ['Composite deck cost per sq ft', '/post/composite-deck-cost-per-square-foot-ottawa', 'What composite costs in Ottawa.'],
    ],
    updated: '2026-11-29', schema: 'Service', serviceType: 'Picture-frame deck borders',
    estimateHeading: 'Add the detail that stands out.', estimatePhoto: X.evening,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-010', path: '/custom-deck-stairs-ottawa', status: 'published', cluster: 'J Stairs, railings, privacy', template: 'Residential service',
    title: 'Custom Deck Stairs in Ottawa | Wide, Lit and Waterfall Stairs',
    desc: 'Custom deck stairs in Ottawa: wide, wraparound, waterfall and picture-frame stairs with lit risers and code handrails. $250 to $700 per step. Free estimate.',
    h1: 'Custom deck stairs in Ottawa',
    eyebrow: 'Stairs worth stopping on',
    lead: 'Wide, wraparound, waterfall and lit stairs in composite, PVC or wood, built to code and designed as part of the deck instead of an afterthought.',
    hero: X.wrapStairs,
    keyword: 'custom deck stairs Ottawa', secondary: ['deck stairs cost Ottawa', 'wraparound deck stairs', 'waterfall deck stairs', 'composite deck stairs'],
    answer: 'Custom deck stairs are stairs designed with the deck: wider than a basic run, often wrapping a corner, cascading in waterfall steps or lit with low-voltage riser lights. In Ottawa we price deck stairs per step, at about $250 to $700 per step depending on the material (wood or PVC) and the style, such as picture-frame or waterfall. Exterior stairs with more than 3 risers need a handrail, and any side more than 600 mm above the ground needs a guard.',
    sections: [
      {
        id: 'styles', eyebrow: 'Stair styles', h2: 'Deck stair styles we build',
        body: ['The stairs are often the first thing you see from the yard. These are the styles we build most.'],
        table: {
          head: ['Style', 'What it looks like', 'Good for'],
          rows: [
            ['Straight run', 'A single flight off one side.', 'Simple access, tight yards.'],
            ['Wide stairs', 'A run several feet wider than standard.', 'Ground-level and low decks; doubles as seating.'],
            ['Wraparound stairs', 'Steps that turn one or more corners of the deck.', 'Low decks that open to the yard on two sides.'],
            ['Waterfall stairs', 'Steps that cascade down with boards wrapping the edges.', 'A finished, premium look.'],
            ['Stairs with a landing', 'A flight that turns at a platform.', 'Raised and second-storey decks.'],
            ['Curved stairs', 'Steps that follow a curve, in bent PVC.', 'Custom designs and curved decks.'],
          ],
        },
        photo: X.porchStairsLit, caption: 'Real Ottawa Deck Pro project: wide composite stairs with LED step lights off a covered porch.',
      },
      {
        id: 'code', eyebrow: 'Built to code', h2: 'Handrails, guards and step size',
        body: ['Stairs are where people trip, so the code is specific. These points are summarized from our [railing height guide](/post/deck-railing-height-code-ontario-ottawa), which cites the 2024 Ontario Building Code.'],
        bullets: [
          'Exterior stairs with more than 3 risers need a handrail, 865 mm to 1,070 mm (about 34 to 42 in) above the stair nosings.',
          'If the side of a stair is more than 600 mm above the ground below, that side needs a guard too.',
          'Rise, run and width have code limits, and every step in a flight must be the same.',
          'Each step rises roughly 7 to 8 inches, so a 3 ft high deck usually needs about 5 risers.',
        ],
        photo: X.whiteRailStairs, caption: 'Real Ottawa Deck Pro project: composite stairs with white aluminum railing and black balusters.',
      },
      {
        id: 'lights', eyebrow: 'Lighting', h2: 'Lit stairs',
        body: [
          'Riser lights make stairs safer at night and are one of the most requested upgrades. We install low-voltage, plug-in lighting in the risers, on posts and under rails, and we plan the wiring during the build so it stays hidden.',
        ],
        photo: X.riserLights, caption: 'Real Ottawa Deck Pro project: composite stair risers with recessed LED lights at dusk.',
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What deck stairs cost in Ottawa',
        body: [
          'We price deck stairs per step: {p-steps} per step, depending on the material (wood or PVC) and the style, such as picture-frame or waterfall stairs. Wide and wraparound stairs count more boards per step, so they sit higher in the range. Handrails and guards are priced per linear ft, like the deck railing.',
        ],
        table: {
          head: ['Example', 'Steps', 'Stairs only'],
          rows: [
            ['Low deck, short run', '3', '{steps:3}'],
            ['Deck about 3 ft up', '5', '{steps:5}'],
            ['Raised deck', '8', '{steps:8}'],
            ['Second-storey deck', '14', '{steps:14}'],
          ],
          note: 'Installed, before tax, from the per-step range. Landings, handrails, guards and lighting are priced on top. The deck calculator includes a simpler stair allowance; your detailed estimate prices the actual steps.',
        },
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Stairs we built', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.brownStairs, X.litStairs, X.litStairsFront, X.stairDetail, X.frameStairs, X.ptStep] },
    calc: { material: 'composite', length: 16, width: 12, rail: 'aluminum', stairs: 'short', title: 'Price the deck and stairs.', text: 'The calculator includes a simple stair allowance. Your detailed estimate prices the actual steps at $250 to $700 per step.' },
    reviews: ['Melanie MacKay', 'Jaclyn Epel', 'cassius miron'],
    faqs: [
      ['How much do deck stairs cost in Ottawa?', 'About $250 to $700 per step, installed and before tax, depending on the material (wood or PVC) and the style, such as picture-frame or waterfall. Handrails, guards and landings are priced on top.'],
      ['Do deck stairs need a handrail in Ontario?', 'Exterior stairs with more than 3 risers need a handrail, mounted 865 mm to 1,070 mm above the stair nosings.'],
      ['Can you replace just my deck stairs?', 'Yes, if the deck is sound. Stairs can be rebuilt on their own, and it is a good time to widen them or add lights.'],
      ['How many steps will my deck need?', 'It depends on the height. Each step rises roughly 7 to 8 inches, so a 3 ft deck needs about 5 risers and a second-storey deck about 14 to 16.'],
      ['Can stair lights be added later?', 'Sometimes, but it is easiest during the build, when the wiring can be hidden. We install low-voltage, plug-in lighting.'],
    ],
    related: [
      ['Picture-frame deck borders', '/picture-frame-deck-borders-ottawa', 'Borders that wrap the stair edges.'],
      ['Walkout basement decks', '/walkout-basement-deck-ottawa', 'Storey-high stair runs.'],
      ['Elevated and second-storey decks', '/elevated-deck-ottawa', 'Stairs with landings.'],
      ['Deck railing height code in Ontario', '/post/deck-railing-height-code-ontario-ottawa', 'Handrails and guards on stairs.'],
      ['Railings', '/railings', 'Aluminum and glass stair railings.'],
      ['Luxury deck construction', '/luxury-deck-ottawa', 'Premium stairs as part of the design.'],
    ],
    sources: [OBC],
    updated: '2026-11-29', schema: 'Service', serviceType: 'Deck stair construction',
    estimateHeading: 'Build stairs worth stopping on.', estimatePhoto: X.greyRaised,
  },

  /* ============================ BATCH 3 (drafts, Nov 30 2026) ============================ */
  {
    id: 'SEO-011', path: '/large-deck-ottawa', status: 'published', cluster: 'A General construction', template: 'Residential service',
    title: 'Large Backyard Decks in Ottawa | 400 to 1,000+ sq ft | Ottawa Deck Pro',
    desc: 'Large backyard decks in Ottawa, from 400 to 1,000+ sq ft: zones for dining and lounging, beams and footings sized for the span, prices by material. Free estimate.',
    h1: 'Large backyard decks in Ottawa',
    eyebrow: 'Room for everyone',
    lead: 'Decks of 400 sq ft and up, laid out in zones for dining, lounging and gathering, with the beams, footings and stairs a big platform needs.',
    hero: X.ptLarge,
    keyword: 'large deck Ottawa', secondary: ['large backyard deck Ottawa', 'big deck builder Ottawa', '500 sq ft deck cost', 'large composite deck Ottawa'],
    answer: 'A large deck is usually anything from about 400 sq ft up to 1,000 sq ft or more: room for a dining table, a lounge set and space to move. In Ottawa, a 500 sq ft deck costs about {deck:500:pt} in pressure-treated wood, {deck:500:composite} in composite and {deck:500:pvc} in PVC, installed and before tax, with railing, stairs and footings on top. Big decks work best when they are planned as zones, with the beams, footings and stairs designed for the span.',
    sections: [
      {
        id: 'size', eyebrow: 'How big is big', h2: 'What counts as a large deck',
        body: [
          'There is no official cut-off. We call a deck large from about 400 sq ft, the point where it stops being a landing with a table and becomes an outdoor floor: dining, lounging, a BBQ station and room for a crowd at the same time.',
          'Use this table as a starting point when you think about how much room you need.',
        ],
        table: {
          head: ['Size', 'Area', 'What fits comfortably'],
          rows: [
            ['20x20', '400 sq ft', 'A dining table for six and a small lounge set, with a clear path to the stairs.'],
            ['24x20', '480 sq ft', 'Dining, lounge and a BBQ zone side by side.'],
            ['30x20', '600 sq ft', 'Three zones, or two zones plus a hot tub corner.'],
            ['32x24', '768 sq ft', 'A large dining area and a full lounge, or two separate seating areas for big gatherings.'],
            ['L-shape or two levels', '1,000 sq ft and up', 'Separate zones along two sides of the house or on two heights.'],
          ],
          note: 'Footprint guides only. A table for six needs roughly a 12x12 ft area including room to pull chairs out, and a hot tub roughly an 8x8 ft corner.',
        },
        photo: E.groundWrap, caption: 'Real Ottawa Deck Pro project: large ground-level composite deck with steps wrapping its edges.',
      },
      {
        id: 'structure', eyebrow: 'What holds it up', h2: 'What changes when a deck gets big',
        body: ['A large deck uses the same materials as a small one, but the structure has more to do. These are the parts we plan most carefully on a big build.'],
        table: {
          head: ['Part', 'What changes on a large deck'],
          rows: [
            ['Beams and footings', 'Long spans are split by one or more beams, and every beam needs its own row of footings. We set them below the frost line with helical piles (our preferred method) or concrete. Footings usually add about $2,000 to $4,000 per deck, more on a very large deck.'],
            ['Joist spacing', 'Composite and PVC boards need tighter joist spacing than wood, so a large composite deck has more joists than the same deck in wood.'],
            ['Board joints', 'Decking comes in fixed lengths. On a long deck we plan where the joints fall, often with a breaker board or a picture-frame band, so the seams look intentional.'],
            ['Drainage and airflow', 'A large, low deck covers a lot of ground. The grade under it should shed water, and the frame needs air so it can dry.'],
            ['Stairs and exits', 'A big deck often needs more than one way down, or wide stairs along one side.'],
          ],
        },
        photo: X.build2, caption: 'Real Ottawa Deck Pro project: a large deck under construction behind a two-storey home.',
      },
      {
        id: 'zones', eyebrow: 'Layout', h2: 'Plan a large deck in zones',
        body: [
          'The best large decks do not feel like one big empty platform. They feel like rooms. We lay them out around how you use the yard, then use borders, steps or a level change to separate the zones.',
        ],
        bullets: [
          'Dining near the kitchen door, so food and dishes travel the shortest distance.',
          'A lounge zone at the far end or a step down, away from the traffic path.',
          'A BBQ station on the side, out of the walkway and downwind of the table where possible.',
          'A hot tub zone with privacy on one or two sides. A hot tub is heavy, so the structure under it is designed for its weight. See our [hot tub deck guide](/post/deck-with-hot-tub-ottawa).',
          'Shade: we also build roofs over decks, pergolas and screened porches, so a covered zone can be part of the plan.',
          'A clear path of about 3 ft from the door to the stairs so nobody walks through the dining area.',
        ],
        photo: E.backyardBlack, caption: 'Real Ottawa Deck Pro project: long low composite deck with black aluminum railing, a dining set and a BBQ.',
      },
      {
        id: 'rules', eyebrow: 'Permits', h2: 'Permits for a large deck in Ottawa',
        body: ['Size alone does not decide whether you need a permit. Height and attachment do. These points are summarized from the City of Ottawa page listed at the bottom of this page.'],
        bullets: [
          'A deck attached to or next to the house with a walking surface more than 600 mm (24 in) above grade needs a building permit.',
          'A freestanding deck needs one if it is more than 10 m² (about 108 sq ft) and more than 600 mm above grade, which a raised large deck usually is.',
          'Any side more than 600 mm above the ground next to it needs a guard under the Ontario Building Code.',
          'Even a low deck still has to meet the zoning rules for your lot. We check your zoning before we design.',
        ],
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What a large deck costs in Ottawa',
        body: [
          'Large decks are priced by area and material like any deck, then railing, stairs and footings are added. Per square foot, a bigger deck can come out slightly lower, because setup, permits and stairs are spread over more area. The total still goes up with every square foot.',
        ],
        table: {
          head: ['Material', '400 sq ft', '600 sq ft', '800 sq ft'],
          rows: [
            ['Pressure-treated', '{deck:400:pt}', '{deck:600:pt}', '{deck:800:pt}'],
            ['Cedar', '{deck:400:cedar}', '{deck:600:cedar}', '{deck:800:cedar}'],
            ['Composite', '{deck:400:composite}', '{deck:600:composite}', '{deck:800:composite}'],
            ['PVC', '{deck:400:pvc}', '{deck:600:pvc}', '{deck:800:pvc}'],
          ],
          note: 'Deck only, installed and before tax, from the same pricing as our calculator. Railing ({r:aluminum} per linear ft for aluminum, {r:glass} for glass), stairs ({p-steps} per step) and footings are added on top.',
        },
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Large decks we built in Ottawa', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo; sizes are not stated unless known.', photos: [X.aerialDeck, X.longRailing, E.diamondAerial, X.whiteRailSide, X.octagon, X.fenceDeck] },
    calc: { material: 'composite', length: 24, width: 20, rail: 'aluminum', stairs: 'short', title: 'Price your large deck.', text: 'Set to a 24 x 20 ft (480 sq ft) composite deck with aluminum railing. Change the size and materials to compare. Footings and extra stair runs are confirmed at the site visit.' },
    reviews: ['Ali Lew', 'Navpreet Saini', 'Sami Beck'],
    faqs: [
      ['How much does a 500 sq ft deck cost in Ottawa?', 'About {deck:500:pt} in pressure-treated wood, {deck:500:composite} in composite and {deck:500:pvc} in PVC for the deck itself, installed and before tax. Railing, stairs and footings are added on top.'],
      ['Is a large deck cheaper per square foot?', 'Usually a little. Fixed costs like setup, permits and stairs are spread over more area. The total still rises with every square foot, and extra beams and footings add to a very large deck.'],
      ['Do I need a permit for a large deck?', 'It depends on height and attachment, not size alone. An attached deck more than 600 mm (24 in) above grade needs a permit, and so does a freestanding deck over 10 m² that is more than 600 mm high. We prepare the drawings and handle the permit.'],
      ['How long does it take to build a large deck?', 'Most standard decks take one to two weeks on site once permits and materials are ready. Large decks, extra levels and features take longer, and weather can shift dates.'],
      ['Should a large deck be one level or two?', 'One level suits a flat yard and a door close to grade. Two levels suit a high back door or a sloped yard, and they make zones feel separate. See [multi-level decks](/multi-level-deck-ottawa).'],
    ],
    related: [
      ['Multi-level decks', '/multi-level-deck-ottawa', 'Split a large deck into two levels.'],
      ['Outdoor dining decks', '/outdoor-dining-deck-ottawa', 'Size the deck around the table.'],
      ['What a $60,000 deck looks like', '/60k-deck-ottawa', 'Sizes and finishes at that budget.'],
      ['20x20 deck cost', '/post/20x20-deck-cost-ottawa', 'Prices for a 400 sq ft deck.'],
      ['16x20 deck cost', '/16x20-deck-cost-ottawa', 'A 320 sq ft option.'],
      ['Luxury deck construction', '/luxury-deck-ottawa', 'Premium materials and details.'],
      ['Decks', '/decks', 'Materials and the full calculator.'],
    ],
    sources: [OTTAWA_PERMITS, OBC],
    updated: '2026-11-30', schema: 'Service', serviceType: 'Large deck construction',
    estimateHeading: 'Plan your large deck with us.', estimatePhoto: X.greyWater,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-012', path: '/40k-deck-ottawa', status: 'published', cluster: 'C Pricing', template: 'Pricing resource',
    title: 'What a $40,000 Deck Looks Like in Ottawa | Ottawa Deck Pro',
    desc: 'What $40,000 buys for a deck in Ottawa: how much deck each material covers, sample composite, PVC and wood combinations with railing and stairs, and what to add later.',
    h1: 'What a $40,000 deck looks like in Ottawa',
    eyebrow: 'Budget planning guide',
    lead: 'A $40,000 budget buys a well-finished mid-size deck in composite or PVC, or a much larger deck in wood. Here is how the numbers work out, from the same pricing as our calculator.',
    hero: X.whiteRailRear,
    keyword: '$40,000 deck', secondary: ['40k deck Ottawa', 'what does a 40000 deck look like', 'deck budget 40000', 'composite deck 40k'],
    answer: 'In Ottawa, $40,000 typically buys a mid-size, low-maintenance deck with railing and stairs. For example, a 320 sq ft composite deck with 48 ft of aluminum railing and 3 steps comes to about {sum:320:composite:48:aluminum:3}, installed and before tax, plus footings at about $2,000 to $4,000. The same money builds a smaller PVC deck or a much larger pressure-treated one. These are illustrative combinations computed from our pricing, not past project budgets.',
    sections: [
      {
        id: 'material', eyebrow: 'By material', h2: 'How much deck $40,000 covers, by material',
        body: ['This is the deck surface alone (framing, decking and labour) that $40,000 pays for in each material. Railing, stairs and footings come out of the same budget, so the real deck is smaller than these numbers.'],
        table: {
          head: ['Material', 'Installed per sq ft', 'Deck surface for $40,000'],
          rows: [
            ['Pressure-treated', '{p:pt}', '{area:40000:pt}'],
            ['Cedar', '{p:cedar}', '{area:40000:cedar}'],
            ['Composite', '{p:composite}', '{area:40000:composite}'],
            ['PVC', '{p:pvc}', '{area:40000:pvc}'],
          ],
          note: 'Installed, before tax, from the same pricing as our calculator. The range is wide because the per sq ft price depends on the product line, height and site.',
        },
      },
      {
        id: 'combos', eyebrow: 'Sample budgets', h2: 'Three ways to spend about $40,000',
        body: ['Illustrative combinations, each with railing and stairs. Add about $2,000 to $4,000 for footings. Where your project lands in each range depends on height, access, the product line and the details you choose.'],
        table: {
          head: ['Combination', 'Deck', 'Railing', 'Stairs', 'Total before footings'],
          rows: [
            ['320 sq ft composite, 48 ft aluminum railing, 3 steps', '{deck:320:composite}', '{rail:48:aluminum}', '{steps:3}', '{sum:320:composite:48:aluminum:3}'],
            ['280 sq ft PVC, 44 ft aluminum railing, 4 steps', '{deck:280:pvc}', '{rail:44:aluminum}', '{steps:4}', '{sum:280:pvc:44:aluminum:4}'],
            ['600 sq ft pressure-treated, 70 ft aluminum railing, 8 steps', '{deck:600:pt}', '{rail:70:aluminum}', '{steps:8}', '{sum:600:pt:70:aluminum:8}'],
          ],
          note: 'Installed, before tax. Not quotes and not past project budgets.',
        },
        photo: X.whiteRailStairs, caption: 'Real Ottawa Deck Pro project: composite stairs with white aluminum railing and black balusters. Budget not published.',
      },
      {
        id: 'includes', eyebrow: 'What it looks like', h2: 'What a $40,000 deck usually includes',
        body: ['At this budget the main choice is size versus material. A low-maintenance composite deck of about 300 sq ft and a pressure-treated deck twice that size can cost about the same. Typical ingredients at this level:'],
        bullets: [
          'A single-level deck off the main door, sized for dining and a small lounge set.',
          'Composite or PVC boards, or pressure-treated wood if you want more area.',
          'Aluminum picket railing, which costs less per foot than glass.',
          'A short set of stairs to the yard. Stairs are priced per step, {p-steps} each.',
          'Helical pile or concrete footings below the frost line.',
        ],
      },
      {
        id: 'priorities', eyebrow: 'Getting the most from it', h2: 'Where to spend and where to save at $40,000',
        body: [
          'Spend on the parts that are hard to change later: the footings, the frame and the size. Boards, railing and stairs are what you see, but the structure under them decides how long the deck lasts.',
          'Some features can wait. Low-voltage lighting, privacy screens and skirting can often be added in a later season if the framing is planned for them now. Tell us what you want eventually, and we design the deck so it can take those additions without rework.',
        ],
        bullets: [
          'Keep the deck low where the yard allows: under 600 mm (24 in) above grade, a deck needs no guard by code and, if freestanding, no permit.',
          'Choose aluminum railing over glass to keep more of the budget for the deck itself.',
          'Use one wide set of stairs instead of two narrow ones.',
          'Ask about a border or contrasting stair nosing instead of a full inlay. It gives a custom look for less.',
        ],
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Mid-size decks we built', sub: 'Real Ottawa Deck Pro projects. Budgets are not published and none is presented as a $40,000 project.', photos: [X.compositeGrill, E.wideStairs, X.greyRaised, X.ptPlatform, X.fenceDeck, X.ptRailing] },
    calc: { material: 'composite', length: 20, width: 16, rail: 'aluminum', stairs: 'short', title: 'See what $40,000 builds.', text: 'Set to a 20 x 16 ft (320 sq ft) composite deck with aluminum railing. Change the size or material to see how far your budget goes. Footings are confirmed after the site visit.' },
    reviews: ['Monalize Maaz', 'Steph Grace', 'Jayms Sabri'],
    faqs: [
      ['What size composite deck can I get for $40,000 in Ottawa?', 'Roughly 300 to 350 sq ft once railing and a few steps are included, depending on height and the product line. As an example, a 320 sq ft composite deck with 48 ft of aluminum railing and 3 steps comes to about {sum:320:composite:48:aluminum:3} before footings and tax.'],
      ['Is $40,000 enough for a PVC deck?', 'Yes, at a smaller size. A 280 sq ft PVC deck with 44 ft of aluminum railing and 4 steps comes to about {sum:280:pvc:44:aluminum:4} before footings and tax.'],
      ['Does $40,000 include footings and the permit?', 'Footings are not in the calculator: they usually add about $2,000 to $4,000 per deck. If your deck needs a permit, we prepare the drawings and handle it as part of the project.'],
      ['Can I add lighting and privacy screens later?', 'Often, yes, if we plan the framing for them now. Tell us at the consultation what you might add, and we build the deck so it can take it.'],
      ['How accurate are these numbers?', 'They are preliminary ranges from the same pricing as our calculator, installed and before tax. Your detailed estimate after the on-site consultation gives the exact price.'],
    ],
    related: [
      ['What a $50,000 deck looks like', '/50k-deck-ottawa', 'The next step up.'],
      ['What a $60,000 deck looks like', '/60k-deck-ottawa', 'Larger and more detailed.'],
      ['How much should you budget for a deck?', '/post/how-much-should-you-budget-for-deck-building-in-ottawa', 'Setting a budget.'],
      ['Composite deck cost per sq ft', '/post/composite-deck-cost-per-square-foot-ottawa', 'What drives composite pricing.'],
      ['16x20 deck cost', '/16x20-deck-cost-ottawa', 'A 320 sq ft deck in detail.'],
      ['Aluminum railing cost', '/post/aluminum-railing-cost-ottawa', 'Railing prices per foot.'],
    ],
    sources: [OTTAWA_PERMITS, OBC],
    updated: '2026-11-30', schema: 'Article',
    estimateHeading: 'Get your $40,000 plan priced exactly.', estimatePhoto: X.evening,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-013', path: '/50k-deck-ottawa', status: 'published', cluster: 'C Pricing', template: 'Pricing resource',
    title: 'What a $50,000 Deck Looks Like in Ottawa | Ottawa Deck Pro',
    desc: 'What $50,000 buys for a deck in Ottawa: 400 sq ft composite or 360 sq ft PVC with railing and stairs, glass vs aluminum, and the details that fit the budget.',
    h1: 'What a $50,000 deck looks like in Ottawa',
    eyebrow: 'Budget planning guide',
    lead: 'At $50,000, most of the budget can go to a larger composite or PVC deck, with room for a premium railing or one or two finishing details. Here is how it adds up.',
    hero: E.diamondAerial,
    keyword: '$50,000 deck', secondary: ['50k deck Ottawa', 'what does a 50000 deck look like', 'deck budget 50000', 'composite deck 50k'],
    answer: 'In Ottawa, $50,000 typically buys a 400 sq ft composite deck or a 350 sq ft PVC deck with aluminum railing and stairs. For example, a 400 sq ft composite deck with 56 ft of aluminum railing and 5 steps comes to about {sum:400:composite:56:aluminum:5}, installed and before tax, plus footings at about $2,000 to $4,000. Choosing glass railing instead of aluminum uses a bigger share of the same budget. These are illustrative combinations from our pricing, not past project budgets.',
    sections: [
      {
        id: 'material', eyebrow: 'By material', h2: 'How much deck $50,000 covers, by material',
        body: ['The deck surface alone (framing, decking and labour) that $50,000 pays for. Railing, stairs and footings come from the same budget, so plan on a smaller deck than these numbers.'],
        table: {
          head: ['Material', 'Installed per sq ft', 'Deck surface for $50,000'],
          rows: [
            ['Pressure-treated', '{p:pt}', '{area:50000:pt}'],
            ['Cedar', '{p:cedar}', '{area:50000:cedar}'],
            ['Composite', '{p:composite}', '{area:50000:composite}'],
            ['PVC', '{p:pvc}', '{area:50000:pvc}'],
          ],
          note: 'Installed, before tax, from the same pricing as our calculator.',
        },
      },
      {
        id: 'combos', eyebrow: 'Sample budgets', h2: 'Three ways to spend about $50,000',
        body: ['Illustrative combinations with railing and stairs. Add about $2,000 to $4,000 for footings. Height, access and the product line decide where your project lands in each range.'],
        table: {
          head: ['Combination', 'Deck', 'Railing', 'Stairs', 'Total before footings'],
          rows: [
            ['400 sq ft composite, 56 ft aluminum railing, 5 steps', '{deck:400:composite}', '{rail:56:aluminum}', '{steps:5}', '{sum:400:composite:56:aluminum:5}'],
            ['360 sq ft PVC, 52 ft aluminum railing, 5 steps', '{deck:360:pvc}', '{rail:52:aluminum}', '{steps:5}', '{sum:360:pvc:52:aluminum:5}'],
            ['400 sq ft composite, 56 ft glass railing, 6 steps', '{deck:400:composite}', '{rail:56:glass}', '{steps:6}', '{sum:400:composite:56:glass:6}'],
          ],
          note: 'Installed, before tax. Not quotes and not past project budgets.',
        },
        photo: X.blackRailCorner, caption: 'Real Ottawa Deck Pro project: grey composite deck with black aluminum railing and a stair opening. Budget not published.',
      },
      {
        id: 'includes', eyebrow: 'What it looks like', h2: 'What a $50,000 deck usually includes',
        body: ['At this level you can usually have a generous size and a premium material, with one or two details that make the deck feel custom.'],
        bullets: [
          'A 20x20 ft class deck: room for a dining table for six and a lounge set.',
          'Composite or PVC from the brands we install, including Trex, TimberTech, Fiberon, Deckorators and Clubhouse.',
          'Black aluminum railing, or glass on the side that faces the view.',
          'Stairs with a picture-frame or contrasting border on the treads.',
          'Room in the budget, depending on size, for low-voltage step lights or a privacy screen beside the table.',
        ],
      },
      {
        id: 'railing', eyebrow: 'The big choice', h2: 'Glass or aluminum railing at $50,000',
        body: [
          'Railing is often the decision that moves a $50,000 deck the most. Glass costs about {r:glass} per linear ft, aluminum about {r:aluminum}. On 56 ft of railing that is {rail:56:glass} for glass against {rail:56:aluminum} for aluminum.',
          'A common compromise is glass on the side that faces the view and aluminum pickets on the sides that face the neighbours. Our [glass vs aluminum railing guide](/post/glass-vs-aluminum-railing-ottawa) covers the trade-offs, including cleaning and privacy.',
        ],
        photo: X.privacyCorner, caption: 'Real Ottawa Deck Pro project: corner of black aluminum privacy screens on a composite balcony deck.',
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Decks in this size range', sub: 'Real Ottawa Deck Pro projects. Budgets are not published and none is presented as a $50,000 project.', photos: [E.modernRail, X.whiteRailSide, X.greyWater, E.twoLevelTown, X.litStairsFront, X.frostedGlass] },
    calc: { material: 'composite', length: 20, width: 20, rail: 'aluminum', stairs: 'short', title: 'See what $50,000 builds.', text: 'Set to a 20 x 20 ft (400 sq ft) composite deck with aluminum railing. Switch to PVC or glass to compare. Footings are confirmed after the site visit.' },
    reviews: ['cassius miron', 'jaydentkk', 'lala tahir'],
    faqs: [
      ['What size composite deck can I get for $50,000 in Ottawa?', 'Around 400 sq ft once railing and stairs are included, depending on height and the product line. A 400 sq ft composite deck with 56 ft of aluminum railing and 5 steps comes to about {sum:400:composite:56:aluminum:5} before footings and tax.'],
      ['Can I get glass railing on a $50,000 deck?', 'Yes. A 400 sq ft composite deck with 56 ft of glass railing and 6 steps comes to about {sum:400:composite:56:glass:6} before footings and tax. Glass on one side only keeps more of the budget for the deck.'],
      ['Is $50,000 enough for a PVC deck?', 'Yes. A 360 sq ft PVC deck with 52 ft of aluminum railing and 5 steps comes to about {sum:360:pvc:52:aluminum:5} before footings and tax.'],
      ['Do you offer financing?', 'We do not offer financing directly, but we can work with a financing partner. Ask us at the consultation.'],
      ['What is not included in these numbers?', 'Footings (about $2,000 to $4,000 per deck), tax, and features such as lighting, privacy screens, skirting or under-deck drainage, which are priced in your detailed estimate.'],
    ],
    related: [
      ['What a $40,000 deck looks like', '/40k-deck-ottawa', 'A smaller budget.'],
      ['What a $60,000 deck looks like', '/60k-deck-ottawa', 'The next step up.'],
      ['20x20 deck cost', '/post/20x20-deck-cost-ottawa', 'A 400 sq ft deck in detail.'],
      ['Glass vs aluminum railing', '/post/glass-vs-aluminum-railing-ottawa', 'Which railing suits your deck.'],
      ['Picture-frame deck borders', '/picture-frame-deck-borders-ottawa', 'A detail that fits this budget.'],
      ['Deck privacy screens', '/deck-privacy-screens-ottawa', 'Privacy beside the table.'],
    ],
    updated: '2026-11-30', schema: 'Article',
    estimateHeading: 'Get your $50,000 plan priced exactly.', estimatePhoto: X.lakeRailing,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-014', path: '/60k-deck-ottawa', status: 'published', cluster: 'C Pricing', template: 'Pricing resource',
    title: 'What a $60,000 Deck Looks Like in Ottawa | Ottawa Deck Pro',
    desc: 'What $60,000 buys for a deck in Ottawa: 480 to 500 sq ft of composite, a PVC deck with glass railing, two levels or premium stairs. Sample budgets from our pricing.',
    h1: 'What a $60,000 deck looks like in Ottawa',
    eyebrow: 'Budget planning guide',
    lead: 'At $60,000 a deck can be large, premium or both: a 500 sq ft composite deck, a PVC deck with glass railing, or a two-level design with feature stairs.',
    hero: X.glassGrey,
    keyword: '$60,000 deck', secondary: ['60k deck Ottawa', 'what does a 60000 deck look like', 'deck budget 60000', 'premium composite deck cost'],
    answer: 'In Ottawa, $60,000 typically buys a large composite deck of about 450 to 500 sq ft with glass or aluminum railing, or a 400 sq ft PVC deck with glass railing. For example, a 500 sq ft composite deck with 60 ft of glass railing and 8 steps comes to about {sum:500:composite:60:glass:8}, installed and before tax, plus footings at about $2,000 to $4,000. At this level a second level, wider stairs or a border are realistic. These are illustrative combinations from our pricing, not past project budgets.',
    sections: [
      {
        id: 'material', eyebrow: 'By material', h2: 'How much deck $60,000 covers, by material',
        body: ['The deck surface alone (framing, decking and labour) that $60,000 pays for. Railing, stairs and footings come out of the same budget.'],
        table: {
          head: ['Material', 'Installed per sq ft', 'Deck surface for $60,000'],
          rows: [
            ['Pressure-treated', '{p:pt}', '{area:60000:pt}'],
            ['Cedar', '{p:cedar}', '{area:60000:cedar}'],
            ['Composite', '{p:composite}', '{area:60000:composite}'],
            ['PVC', '{p:pvc}', '{area:60000:pvc}'],
          ],
          note: 'Installed, before tax, from the same pricing as our calculator.',
        },
      },
      {
        id: 'combos', eyebrow: 'Sample budgets', h2: 'Three ways to spend about $60,000',
        body: ['Illustrative combinations with railing and stairs. Add about $2,000 to $4,000 for footings.'],
        table: {
          head: ['Combination', 'Deck', 'Railing', 'Stairs', 'Total before footings'],
          rows: [
            ['480 sq ft composite, 60 ft aluminum railing, 6 steps', '{deck:480:composite}', '{rail:60:aluminum}', '{steps:6}', '{sum:480:composite:60:aluminum:6}'],
            ['500 sq ft composite, 60 ft glass railing, 8 steps', '{deck:500:composite}', '{rail:60:glass}', '{steps:8}', '{sum:500:composite:60:glass:8}'],
            ['400 sq ft PVC, 56 ft glass railing, 6 steps', '{deck:400:pvc}', '{rail:56:glass}', '{steps:6}', '{sum:400:pvc:56:glass:6}'],
          ],
          note: 'Installed, before tax. Not quotes and not past project budgets.',
        },
        photo: X.twoLevel, caption: 'Real Ottawa Deck Pro project: two-level grey composite deck with riser lights and white railing. Budget not published.',
      },
      {
        id: 'includes', eyebrow: 'What it looks like', h2: 'What a $60,000 deck usually includes',
        body: ['This is where a deck starts to be designed as a whole, not just sized. Depending on the size you choose, the budget can include:'],
        bullets: [
          'A deck of around 450 to 500 sq ft in composite, or a smaller PVC deck.',
          'Two levels joined by wide steps, which suits a high back door or a sloped yard. See [multi-level decks](/multi-level-deck-ottawa).',
          'Glass railing on the view side, or full black aluminum railing.',
          'Picture-frame borders and stairs with low-voltage riser lights.',
          'A privacy screen or skirting, priced in your detailed estimate.',
        ],
      },
      {
        id: 'design', eyebrow: 'Design first', h2: 'Why design matters more at $60,000',
        body: [
          'With more to spend, there are more decisions: level heights, where the stairs land, which sides get glass, where the lights go. Each one is easy to change on a drawing and expensive to change on site.',
          'That is why our complimentary on-site consultation ends with a detailed estimate, a 2D layout and realistic 3D renderings. You see the deck from the kitchen and from the yard before anything is built, and you can move money between features before you commit.',
        ],
        photo: X.frameStairs, caption: 'Real Ottawa Deck Pro project: composite deck with a picture-frame border and lit cascading stairs.',
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Larger and more detailed decks', sub: 'Real Ottawa Deck Pro projects. Budgets are not published and none is presented as a $60,000 project.', photos: [X.secondStoreyGlass, E.groundWrap, X.raisedScreen, X.multiLevel, X.whiteRailRaised, X.porchStairsLit] },
    calc: { material: 'composite', length: 24, width: 20, rail: 'glass', stairs: 'short', title: 'See what $60,000 builds.', text: 'Set to a 24 x 20 ft (480 sq ft) composite deck with glass railing. Change the size or materials to compare. Footings and stair counts are confirmed after the site visit.' },
    reviews: ['Melanie MacKay', 'R As', 'Qamar Sami'],
    faqs: [
      ['What size deck can I get for $60,000 in Ottawa?', 'In composite with railing and stairs, about 450 to 500 sq ft, depending on height and the product line. In PVC with glass railing, about 400 sq ft. In pressure-treated wood, much larger.'],
      ['Can a $60,000 budget include two levels?', 'Often, yes. Two levels add framing and the steps between them ({p-steps} per step), so the total area is usually a little smaller than a single-level deck at the same budget.'],
      ['Is PVC worth it over composite at this budget?', 'PVC costs more per sq ft ({p:pvc} against {p:composite} for composite) and we show both side by side at the consultation. Both need no staining. The choice usually comes down to the product line, colour and feel you prefer.'],
      ['What is not included in these numbers?', 'Footings (about $2,000 to $4,000 per deck), tax, and features such as lighting, privacy screens, skirting or under-deck drainage, which are priced in your detailed estimate.'],
      ['Can I see the design before I commit?', 'Yes. The complimentary consultation includes a detailed estimate, a 2D layout and realistic 3D renderings.'],
    ],
    related: [
      ['What a $50,000 deck looks like', '/50k-deck-ottawa', 'A smaller budget.'],
      ['What a $75,000 deck looks like', '/75k-deck-ottawa', 'The next step up.'],
      ['Large backyard decks', '/large-deck-ottawa', 'Decks of 400 sq ft and up.'],
      ['Multi-level decks', '/multi-level-deck-ottawa', 'Two levels joined by steps.'],
      ['Custom deck stairs', '/custom-deck-stairs-ottawa', 'Wide, lit and waterfall stairs.'],
      ['Deck cost in Ottawa', '/post/deck-cost-ottawa', 'Our full pricing guide.'],
    ],
    updated: '2026-11-30', schema: 'Article',
    estimateHeading: 'Get your $60,000 plan priced exactly.', estimatePhoto: X.greyStairs,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-015', path: '/75k-deck-ottawa', status: 'published', cluster: 'C Pricing', template: 'Pricing resource',
    title: 'What a $75,000 Deck Looks Like in Ottawa | Ottawa Deck Pro',
    desc: 'What $75,000 buys for a deck in Ottawa: 600 sq ft composite or 500 sq ft PVC with glass railing, raised and walkout decks, lit stairs and finished undersides.',
    h1: 'What a $75,000 deck looks like in Ottawa',
    eyebrow: 'Budget planning guide',
    lead: 'At $75,000 a deck becomes a full outdoor living space: 500 to 600 sq ft in composite or PVC, a raised or two-level layout, and the finishing that makes it feel complete.',
    hero: X.aerialDeck,
    keyword: '$75,000 deck', secondary: ['75k deck Ottawa', 'what does a 75000 deck look like', 'deck budget 75000', 'luxury composite deck cost Ottawa'],
    answer: 'In Ottawa, $75,000 typically buys a 500 to 600 sq ft composite or PVC deck with premium railing, a full set of stairs and finishing details. For example, a 500 sq ft PVC deck with 64 ft of glass railing and 8 steps comes to about {sum:500:pvc:64:glass:8}, installed and before tax, plus footings at about $2,000 to $4,000. On a raised or walkout deck, more of the budget goes to height, stairs and the space below. These are illustrative combinations from our pricing, not past project budgets.',
    sections: [
      {
        id: 'material', eyebrow: 'By material', h2: 'How much deck $75,000 covers, by material',
        body: ['The deck surface alone (framing, decking and labour) that $75,000 pays for. At this budget, railing, stairs and finishing take a larger share, so the deck itself is smaller than these numbers.'],
        table: {
          head: ['Material', 'Installed per sq ft', 'Deck surface for $75,000'],
          rows: [
            ['Pressure-treated', '{p:pt}', '{area:75000:pt}'],
            ['Cedar', '{p:cedar}', '{area:75000:cedar}'],
            ['Composite', '{p:composite}', '{area:75000:composite}'],
            ['PVC', '{p:pvc}', '{area:75000:pvc}'],
          ],
          note: 'Installed, before tax, from the same pricing as our calculator.',
        },
        photo: X.elevatedPrivacy, caption: 'Real Ottawa Deck Pro project: elevated composite deck with black aluminum privacy screens above an interlock patio. Budget not published.',
      },
      {
        id: 'combos', eyebrow: 'Sample budgets', h2: 'Three ways to spend about $75,000',
        body: ['Illustrative combinations with railing and stairs. Add about $2,000 to $4,000 for footings. The 10-step example suits a raised deck; a deck a full storey up usually needs 14 to 16 steps.'],
        table: {
          head: ['Combination', 'Deck', 'Railing', 'Stairs', 'Total before footings'],
          rows: [
            ['600 sq ft composite, 70 ft aluminum railing, 8 steps', '{deck:600:composite}', '{rail:70:aluminum}', '{steps:8}', '{sum:600:composite:70:aluminum:8}'],
            ['500 sq ft PVC, 64 ft glass railing, 8 steps', '{deck:500:pvc}', '{rail:64:glass}', '{steps:8}', '{sum:500:pvc:64:glass:8}'],
            ['600 sq ft PVC, 70 ft aluminum railing, 10 steps', '{deck:600:pvc}', '{rail:70:aluminum}', '{steps:10}', '{sum:600:pvc:70:aluminum:10}'],
          ],
          note: 'Installed, before tax. Not quotes and not past project budgets.',
        },
      },
      {
        id: 'includes', eyebrow: 'What it looks like', h2: 'What a $75,000 deck usually includes',
        body: ['Projects at this level are usually planned as a whole backyard space rather than a platform. Depending on the size and height, the budget can include:'],
        bullets: [
          'A 500 to 600 sq ft deck in composite or PVC, often on two levels or raised over a walkout.',
          'Glass railing where the view matters and black aluminum elsewhere.',
          'Wide or wraparound stairs with low-voltage riser lights.',
          'A finished underside on a raised deck: composite skirting with a storage door, or under-deck drainage with Trex RainEscape so the space below stays dry.',
          'Privacy walls in aluminum or PVC where the deck faces neighbours.',
        ],
      },
      {
        id: 'raised', eyebrow: 'Height changes the math', h2: 'A $75,000 raised or walkout deck',
        body: [
          'On a deck a full storey up, the same budget buys less area, because height adds taller posts, beams, guards on every open side, a permit and a long stair run. A storey usually takes 14 to 16 steps: 14 steps alone come to about {steps:14}.',
          'In return you get two spaces: the deck off the kitchen and a covered area below it. See [walkout basement decks](/walkout-basement-deck-ottawa) for how we plan both levels together.',
        ],
        photo: X.storeyEnclosure, caption: 'Real Ottawa Deck Pro project: second-storey composite deck with black aluminum railing, stairs and enclosed under-deck storage.',
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Outdoor living decks we built', sub: 'Real Ottawa Deck Pro projects. Budgets are not published and none is presented as a $75,000 project.', photos: [X.twoLevelWhite, X.raisedStorage, X.wrapStairs, X.riserLights, E.backyardBlack, X.glassStairs] },
    calc: { material: 'pvc', length: 25, width: 20, rail: 'glass', stairs: 'flight', title: 'See what $75,000 builds.', text: 'Set to a 25 x 20 ft (500 sq ft) PVC deck with glass railing and a full flight of stairs. The stair option is a typical allowance; tall runs are priced per step after the site visit.' },
    beforeAfter: ['ba-stittsville-covered'],
    reviews: ['Ahnaf Khan', 'hanan atwy', 'Joelle Makdessi'],
    faqs: [
      ['What size deck can I get for $75,000 in Ottawa?', 'With railing and stairs, about 500 to 600 sq ft in composite or PVC on a low to mid-height deck. A deck a full storey up gets less area for the same budget because of the structure and stairs.'],
      ['Does $75,000 include under-deck drainage or skirting?', 'They can fit within the budget, depending on size. They are priced in your detailed estimate. Drainage has to be planned before the decking goes on.'],
      ['Do I need a permit for a deck at this level?', 'Height decides, not budget. An attached deck more than 600 mm (24 in) above grade needs a permit in Ottawa. We prepare the drawings and handle it.'],
      ['Can I add a roof or pergola?', 'Yes. We build roofs over decks, pergolas, screened porches and three-season rooms. They are priced in your detailed estimate, and the framing is planned for them from the start.'],
      ['Do you offer financing?', 'We do not offer financing directly, but we can work with a financing partner. Ask us at the consultation.'],
    ],
    related: [
      ['What a $60,000 deck looks like', '/60k-deck-ottawa', 'A smaller budget.'],
      ['What a $100,000 deck looks like', '/100k-deck-ottawa', 'A full outdoor transformation.'],
      ['Walkout basement decks', '/walkout-basement-deck-ottawa', 'An upper deck and a usable space below.'],
      ['Elevated and second-storey decks', '/elevated-deck-ottawa', 'Structure, guards and permits.'],
      ['Deck skirting', '/deck-skirting-ottawa', 'Finish the space under the deck.'],
      ['Luxury deck construction', '/luxury-deck-ottawa', 'Premium materials and details.'],
    ],
    sources: [OTTAWA_PERMITS],
    updated: '2026-11-30', schema: 'Article',
    estimateHeading: 'Get your $75,000 plan priced exactly.', estimatePhoto: X.treetopDeck,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-016', path: '/100k-deck-ottawa', status: 'published', cluster: 'C Pricing', template: 'Pricing resource',
    title: 'What a $100,000 Deck Looks Like in Ottawa | Ottawa Deck Pro',
    desc: 'What a $100,000 deck and outdoor living project looks like in Ottawa: 700 to 1,000 sq ft, PVC and glass, multiple zones and covered space. Sample budgets.',
    h1: 'What a $100,000 deck looks like in Ottawa',
    eyebrow: 'Budget planning guide',
    lead: 'At $100,000 the project is usually a full backyard transformation: a large composite or PVC deck in several zones, glass railing, feature stairs and covered or private space.',
    hero: X.litScreenPorch,
    keyword: '$100,000 deck', secondary: ['100k deck Ottawa', '100000 outdoor living project', 'luxury deck cost Ottawa', 'backyard transformation cost Ottawa'],
    answer: 'In Ottawa, $100,000 typically buys a 700 to 1,000 sq ft composite deck or a 700 sq ft PVC deck with glass railing and full stairs, or a smaller deck plus a roof, pergola or other features. For example, a 700 sq ft PVC deck with 80 ft of glass railing and 14 steps comes to about {sum:700:pvc:80:glass:14}, installed and before tax, plus footings at about $2,000 to $4,000. These are illustrative combinations from our pricing, not past project budgets.',
    sections: [
      {
        id: 'material', eyebrow: 'By material', h2: 'How much deck $100,000 covers, by material',
        body: ['The deck surface alone (framing, decking and labour) that $100,000 pays for. Few projects at this level spend it all on area: railing, stairs, structure and features take a large share.'],
        table: {
          head: ['Material', 'Installed per sq ft', 'Deck surface for $100,000'],
          rows: [
            ['Pressure-treated', '{p:pt}', '{area:100000:pt}'],
            ['Cedar', '{p:cedar}', '{area:100000:cedar}'],
            ['Composite', '{p:composite}', '{area:100000:composite}'],
            ['PVC', '{p:pvc}', '{area:100000:pvc}'],
          ],
          note: 'Installed, before tax, from the same pricing as our calculator.',
        },
        photo: X.loungeBalcony, caption: 'Real Ottawa Deck Pro project: composite deck lounge area with full skirting beneath a glass-railed balcony. Budget not published.',
      },
      {
        id: 'combos', eyebrow: 'Sample budgets', h2: 'Three ways to spend about $100,000',
        body: ['Illustrative combinations with railing and stairs. Add about $2,000 to $4,000 for footings, more on a very large deck.'],
        table: {
          head: ['Combination', 'Deck', 'Railing', 'Stairs', 'Total before footings'],
          rows: [
            ['1,000 sq ft composite, 100 ft aluminum railing, 14 steps', '{deck:1000:composite}', '{rail:100:aluminum}', '{steps:14}', '{sum:1000:composite:100:aluminum:14}'],
            ['800 sq ft composite, 90 ft glass railing, 10 steps', '{deck:800:composite}', '{rail:90:glass}', '{steps:10}', '{sum:800:composite:90:glass:10}'],
            ['700 sq ft PVC, 80 ft glass railing, 14 steps', '{deck:700:pvc}', '{rail:80:glass}', '{steps:14}', '{sum:700:pvc:80:glass:14}'],
          ],
          note: 'Installed, before tax. Not quotes and not past project budgets.',
        },
      },
      {
        id: 'includes', eyebrow: 'What it looks like', h2: 'What a $100,000 project usually includes',
        body: ['At this budget, the question is less how big and more what the space does. A typical plan combines several of these:'],
        bullets: [
          'Several zones: dining by the kitchen, a lounge, a hot tub area and wide steps to the yard.',
          'Premium PVC or capped composite, picture-frame borders and inlays, and curved PVC edges or curved stairs where they suit the design.',
          'Glass railing on the view side, black aluminum elsewhere.',
          'Low-voltage lighting on stairs, posts and under rails.',
          'Covered space: a roof over the deck, a pergola, a screened porch or a three-season room, priced in your detailed estimate.',
          'A finished underside on raised sections: skirting, storage or a dry space below with Trex RainEscape.',
        ],
      },
      {
        id: 'design', eyebrow: 'See it first', h2: 'Every detail in 3D before we build',
        body: [
          'A project of this size has too many decisions to make from a sketch. After the complimentary on-site consultation you get a detailed estimate, a 2D layout and realistic 3D renderings, so you can move budget between area and features before anything is built. Below is a real project: the 3D design the client approved, and the deck our crew built from it.',
        ],
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Premium projects we built', sub: 'Real Ottawa Deck Pro projects. Budgets are not published and none is presented as a $100,000 project.', photos: [X.hero, X.glassGrey, X.frameStairs, X.secondStoreyGlass, E.diamondAerial, X.porchStairsLit] },
    designVsBuilt: true,
    calc: { material: 'pvc', length: 28, width: 25, rail: 'glass', stairs: 'flight', title: 'See what $100,000 builds.', text: 'Set to a 28 x 25 ft (700 sq ft) PVC deck with glass railing and a full flight of stairs. Roofs, lighting and other features are added in your detailed estimate.' },
    reviews: ['Peter', 'henry shikongo', 'Mick Schieda'],
    faqs: [
      ['What does a $100,000 deck look like in Ottawa?', 'Usually a large deck of 700 to 1,000 sq ft in composite or PVC with glass or aluminum railing and full stairs, or a smaller deck with covered space, lighting and finishing details.'],
      ['Can a $100,000 budget include a roof or pergola?', 'Yes. We build roofs over decks, pergolas, screened porches and three-season rooms. They are priced in your detailed estimate, and they reduce the deck area the same budget can cover.'],
      ['Do you build curved decks?', 'Yes. We bend PVC decking on site with a heat-bending machine for curved edges, and we build curved stairs.'],
      ['Which brands do you install?', 'We install Trex, TimberTech, Fiberon, Deckorators, Regal, Fortress, Envision and Clubhouse, and we can work with other brands too.'],
      ['Do you offer financing?', 'We do not offer financing directly, but we can work with a financing partner. Ask us at the consultation.'],
    ],
    related: [
      ['What a $75,000 deck looks like', '/75k-deck-ottawa', 'A smaller budget.'],
      ['Luxury deck construction', '/luxury-deck-ottawa', 'Premium materials and details.'],
      ['Large backyard decks', '/large-deck-ottawa', 'Decks of 400 sq ft and up.'],
      ['Modern deck design', '/modern-contemporary-deck-design-ottawa', 'Clean lines, black and glass.'],
      ['Backyard makeovers', '/backyard-makeover', 'The whole yard, designed together.'],
      ['Picture-frame deck borders', '/picture-frame-deck-borders-ottawa', 'The finishing border.'],
    ],
    updated: '2026-11-30', schema: 'Article',
    estimateHeading: 'Plan your outdoor transformation.', estimatePhoto: X.elevatedScreen,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-017', path: '/two-tone-and-multi-colour-decking-ottawa', status: 'published', cluster: 'D Premium', template: 'Premium design',
    title: 'Two-Tone and Multi-Colour Decking in Ottawa | Ottawa Deck Pro',
    desc: 'Two-tone composite and PVC decking in Ottawa: contrasting borders, stair nosing, fascia and inlays, how to pick colours that suit your house, and what it costs.',
    h1: 'Two-tone and multi-colour decking in Ottawa',
    eyebrow: 'Colour as a design tool',
    lead: 'A second board colour on the borders, stairs, fascia or an inlay turns a plain deck into a designed one. Here is where contrast works and how to choose it.',
    hero: X.riserLights,
    keyword: 'two tone deck Ottawa', secondary: ['two tone composite decking', 'multi colour deck', 'contrasting deck border', 'deck colour combinations'],
    answer: 'Two-tone decking uses two board colours on one deck: usually a main field in one colour and a border, stair nosing, fascia or inlay in a darker or lighter one. In composite and PVC the colour is built into the board, so the contrast holds without paint or stain. The boards cost about the same per sq ft in either colour; the extra cost comes from the borders and inlays that create the contrast, which need added framing, more cuts and more labour.',
    sections: [
      {
        id: 'styles', eyebrow: 'Ways to use two colours', h2: 'Two-tone deck styles',
        body: ['The second colour works best in a few deliberate places, not scattered across the deck.'],
        table: {
          head: ['Style', 'Where the second colour goes', 'Effect'],
          rows: [
            ['Contrasting border', 'A picture-frame border around the edge.', 'Outlines the deck and hides cut board ends.'],
            ['Stair nosing', 'The front board of each tread.', 'Makes each step easy to see, especially with riser lights.'],
            ['Fascia and risers', 'The boards that cover the frame and the stair risers.', 'Frames the deck from the yard.'],
            ['Inlay', 'A band, diamond or pattern inside the field.', 'A focal point in the middle of the deck.'],
            ['Zones', 'A different field colour for each area or level.', 'Separates dining from lounging without a step.'],
          ],
        },
        photo: X.pictureFrame, caption: 'Real Ottawa Deck Pro project: composite deck boards with a contrasting picture-frame inlay.',
      },
      {
        id: 'inlays', eyebrow: 'Inlays and patterns', h2: 'Inlays: when contrast becomes the feature',
        body: [
          'An inlay sets a shape in a second colour inside the main field of boards. The diamond below is a real example: two contrasting diamonds that mark the centre of each area on a large deck.',
          'Inlays need blocking in the frame wherever a board ends or changes direction, so they are planned on the drawings before the decking goes on. That makes them easiest on a new deck or a full replacement.',
        ],
        photo: E.diamondAerial, caption: 'Real Ottawa Deck Pro project: aerial view of a composite deck with two contrasting diamond inlays.',
      },
      {
        id: 'choose', eyebrow: 'Choosing colours', h2: 'How to choose a colour combination',
        body: ['We bring physical samples to the consultation so you can see them against your house in daylight. These rules of thumb help narrow the choice:'],
        bullets: [
          'Take the darker colour from something already on the house, such as the roof, the window frames or the railing.',
          'Keep the contrast to two colours. A third colour usually looks busy on a deck.',
          'Darker boards get warmer in full sun than lighter ones. If the deck faces south or west, consider the lighter colour for the main field.',
          'Use the darker colour where edges matter for safety: stair nosing and the border at a step down.',
          'Match the border colour to black or white aluminum railing so the railing and deck read as one design.',
        ],
        photo: X.wrapStairs, caption: 'Real Ottawa Deck Pro project: wraparound composite stairs with LED riser lights and contrasting fascia.',
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What two-tone decking costs',
        body: [
          'The decking is priced per sq ft whatever the colour: about {p:composite} for composite and {p:pvc} for PVC, installed and before tax. The contrast itself is priced in your detailed estimate, because it depends on how much border, nosing and inlay the design has.',
        ],
        table: {
          head: ['Cost driver', 'Why it moves the price'],
          rows: [
            ['Border length', 'The perimeter, plus any bands between zones.'],
            ['Single or double border', 'A double border doubles the cutting and blocking.'],
            ['Inlays and patterns', 'Diamonds and bands need the most framing and cutting.'],
            ['Stairs', '{p-steps} per step, by material and style.'],
            ['Product lines', 'Some colours are only made in certain product lines, which can change the per sq ft price.'],
          ],
        },
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Two-tone details we built', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.frameStairs, X.multiLevel, E.floatingGrey, X.litStairs, X.brownStairs, X.twoLevel] },
    calc: { material: 'composite', length: 16, width: 14, rail: 'aluminum', stairs: 'short', title: 'Price the deck first.', text: 'Get a starting range for the deck itself. Borders, nosing and inlays in a second colour are added in your detailed estimate.' },
    reviews: ['Grayce Trebinskie', 'Jason Hanna', 'Devan Kelly'],
    faqs: [
      ['Does two-tone decking cost more?', 'The boards cost about the same per sq ft in either colour. The extra cost comes from the borders, nosing and inlays that create the contrast, which need more framing, cuts and labour.'],
      ['Can I mix two brands or product lines?', 'It is possible, but we usually recommend two colours from the same product line so the texture, finish and warranty match. We show you samples side by side.'],
      ['Should the border be darker or lighter?', 'Usually darker. A darker border outlines the deck and hides wear at the edges. A lighter border can work on a dark field. Samples on site settle it.'],
      ['Can I add a contrasting border to my existing deck?', 'Usually only when the boards are replaced, because the border needs blocking in the frame. A resurfacing or a full replacement is the right time.'],
      ['Does two-tone work on PVC and wood?', 'Yes on PVC. On wood the contrast comes from stain, which needs refinishing over time, so two-tone is most common on composite and PVC.'],
    ],
    related: [
      ['Picture-frame deck borders', '/picture-frame-deck-borders-ottawa', 'The most common place for a second colour.'],
      ['Deck fascia and trim', '/premium-fascia-and-trim-details-ottawa', 'Contrasting fascia and risers.'],
      ['Modern deck design', '/modern-contemporary-deck-design-ottawa', 'Colour palettes for a modern deck.'],
      ['Custom deck stairs', '/custom-deck-stairs-ottawa', 'Contrasting nosing and lit risers.'],
      ['Luxury deck construction', '/luxury-deck-ottawa', 'Premium details, planned together.'],
      ['Composite vs wood decking', '/post/composite-vs-wood-decking-for-ottawa-homeowners-which-is-the-right-choice', 'Pros and cons.'],
    ],
    updated: '2026-11-30', schema: 'Service', serviceType: 'Two-tone deck design and installation',
    estimateHeading: 'Design your colour combination.', estimatePhoto: X.afterCovered,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-018', path: '/modern-contemporary-deck-design-ottawa', status: 'published', cluster: 'D Premium', template: 'Premium design',
    title: 'Modern Deck Design in Ottawa | Contemporary Decks | Ottawa Deck Pro',
    desc: 'Modern and contemporary deck design in Ottawa: grey and charcoal composite, black aluminum and glass railings, horizontal privacy slats and lit stairs. Free estimate.',
    h1: 'Modern deck design in Ottawa',
    eyebrow: 'Clean lines, fewer materials',
    lead: 'Grey and charcoal boards, black aluminum and glass, horizontal slats and light built into the stairs: the details that make a deck look contemporary, and how we build them.',
    hero: X.screenClose,
    keyword: 'modern deck design Ottawa', secondary: ['contemporary deck Ottawa', 'modern composite deck', 'black railing modern deck', 'minimalist deck design'],
    answer: 'A modern deck is defined by clean lines and a short list of materials: grey, charcoal or warm wood-tone composite or PVC, black aluminum or glass railing, horizontal privacy slats, flush fascia and lighting built into the stairs. The structure is the same as any deck. What makes it modern is the restraint: one board colour or a single contrast, straight runs, simple railing profiles and nothing that looks added on.',
    sections: [
      {
        id: 'elements', eyebrow: 'The vocabulary', h2: 'The elements of a modern deck',
        body: ['Modern design is mostly a set of consistent choices. These are the ones we come back to most.'],
        table: {
          head: ['Element', 'Modern choice', 'Why it works'],
          rows: [
            ['Decking', 'Grey, charcoal or a warm wood-tone composite or PVC.', 'Even colour and no staining. Reads as a clean surface.'],
            ['Railing', 'Black aluminum pickets, or glass panels.', 'Thin profiles keep the view open.'],
            ['Privacy', 'Horizontal aluminum slats or louvres.', 'Echoes the board lines and blocks the view without a solid wall.'],
            ['Edges', 'Picture-frame border and matching fascia.', 'No cut board ends, no raw framing.'],
            ['Stairs', 'Wide, closed risers, low-voltage riser lights.', 'Strong horizontal lines and safe at night.'],
            ['Underneath', 'Composite skirting or a finished, dry space below.', 'The deck looks like part of the house.'],
          ],
        },
        photo: X.secondStoreyGlass, caption: 'Real Ottawa Deck Pro project: second-storey composite deck with black-framed glass railing.',
      },
      {
        id: 'railing', eyebrow: 'Railing', h2: 'Black aluminum or glass?',
        body: [
          'Black aluminum picket railing is the most common modern choice: thin, crisp and low-maintenance. Glass keeps the view fully open and suits decks that look over a yard, a ravine or the water. Many modern decks use both: glass on the view side and pickets on the sides that face neighbours.',
          'Whatever the style, the guard has to meet the code. For a house deck, the Ontario Building Code requires a guard where the deck is more than 600 mm above the ground next to it, at least 900 mm (about 36 in) high when the deck is 1.8 m or less above grade and at least 1,070 mm (about 42 in) when it is higher. More in our [railing height guide](/post/deck-railing-height-code-ontario-ottawa).',
        ],
        photo: X.blackRailCorner, caption: 'Real Ottawa Deck Pro project: grey composite deck with black aluminum railing and a stair opening.',
      },
      {
        id: 'palette', eyebrow: 'Colour', h2: 'Modern colour palettes',
        body: ['A modern palette is short. These combinations work well on Ottawa homes, from brick to light siding.'],
        bullets: [
          'Grey deck, black railing, black privacy slats: the most common modern look, and easy to match to dark window frames.',
          'Charcoal deck, black railing: darker and more dramatic. Darker boards get warmer in full sun.',
          'Warm wood-tone composite, black railing: modern lines with a softer, natural colour.',
          'Light grey deck, white railing: bright and clean, good against light siding.',
          'Any of the above with a single contrasting border. See [two-tone decking](/two-tone-and-multi-colour-decking-ottawa).',
        ],
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What a modern deck costs in Ottawa',
        body: [
          'Modern decks are priced like any deck: about {p:composite} per sq ft for composite and {p:pvc} for PVC, installed and before tax, with aluminum railing at {r:aluminum} per linear ft and glass at {r:glass}. Stairs are {p-steps} per step and footings usually add about $2,000 to $4,000 per deck. Privacy slats, lighting and skirting are priced in your detailed estimate.',
          'As an illustration, a 320 sq ft composite deck with 48 ft of aluminum railing and 4 steps comes to about {sum:320:composite:48:aluminum:4}. The same deck with glass railing comes to about {sum:320:composite:48:glass:4}.',
        ],
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Modern decks we built', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.glassGrey, E.modernRail, X.privacyCorner, X.whiteRailSide, X.litStairs, X.evening] },
    calc: { material: 'composite', length: 20, width: 16, rail: 'aluminum', stairs: 'short', title: 'Price your modern deck.', text: 'Set to a 20 x 16 ft composite deck with aluminum railing. Switch to glass to compare. Privacy slats and lighting are added in your detailed estimate.' },
    reviews: ['Elliott Hardy', 'Joey Eid', 'Peggea B'],
    faqs: [
      ['What makes a deck look modern?', 'Clean lines and a short list of materials: one board colour or a single contrast, black aluminum or glass railing, horizontal privacy slats, flush fascia and lit stairs.'],
      ['Is black railing a good choice for a modern deck?', 'Yes. Black aluminum is the most common modern railing. It is thin, low-maintenance and matches dark window frames. Glass is the other option where the view matters.'],
      ['Which decking colour looks most modern?', 'Grey and charcoal are the most common, but a warm wood-tone composite with black railing also reads as modern. We bring samples so you can see them against your house.'],
      ['Can you make my existing deck look modern?', 'Often. New railing, privacy slats and lighting can change the look of a sound deck. If the boards are worn, resurfacing or a [deck replacement](/deck-replacement-ottawa) gives the cleanest result.'],
      ['Do modern decks cost more?', 'Not by themselves. Cost comes from the material, the railing and the features you choose. Glass railing and premium PVC push a modern deck up; aluminum and composite keep it closer to a standard deck.'],
    ],
    related: [
      ['Two-tone decking', '/two-tone-and-multi-colour-decking-ottawa', 'One contrast, used well.'],
      ['Deck privacy screens', '/deck-privacy-screens-ottawa', 'Horizontal slats and louvres.'],
      ['Glass vs aluminum railing', '/post/glass-vs-aluminum-railing-ottawa', 'Which railing suits your deck.'],
      ['Picture-frame deck borders', '/picture-frame-deck-borders-ottawa', 'Clean edges.'],
      ['Custom deck stairs', '/custom-deck-stairs-ottawa', 'Wide, closed and lit stairs.'],
      ['Railings', '/railings', 'Aluminum and glass collections.'],
    ],
    sources: [OBC],
    updated: '2026-11-30', schema: 'Service', serviceType: 'Modern deck design and construction',
    estimateHeading: 'Design your modern deck.', estimatePhoto: X.greyStairs,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-019', path: '/outdoor-dining-deck-ottawa', status: 'published', cluster: 'D Premium', template: 'Premium design',
    title: 'Outdoor Dining Decks in Ottawa | Size and Layout | Ottawa Deck Pro',
    desc: 'Plan an outdoor dining deck in Ottawa: how much space a table for 4, 6, 8 or 10 needs, where the BBQ goes, shade and privacy, and what it costs. Free estimate.',
    h1: 'Outdoor dining decks in Ottawa',
    eyebrow: 'Built around the table',
    lead: 'A dining deck starts with the table: how many people, where the BBQ goes, how food gets from the kitchen and where the shade falls at dinner time.',
    hero: E.backyardBlack,
    keyword: 'outdoor dining deck Ottawa', secondary: ['deck size for dining table', 'deck for outdoor dining', 'BBQ deck layout', 'how big should a deck be for a table'],
    answer: 'An outdoor dining deck is sized around the table plus room to pull chairs out and walk behind them. As a guide, a table for six needs roughly a 12x12 ft area and a table for eight about 12x14 ft, plus a clear path of about 3 ft from the door to the stairs and space for the BBQ. In Ottawa, a 16x16 ft (256 sq ft) dining deck costs about {deck:256:pt} in pressure-treated wood and {deck:256:composite} in composite, installed and before tax, before railing, stairs and footings.',
    sections: [
      {
        id: 'size', eyebrow: 'Sizing', h2: 'How big a deck you need for a dining table',
        body: ['Measure the table, then add about 3 ft on every side where people sit, so chairs can slide out and someone can walk behind them. These are planning areas for the dining zone alone.'],
        table: {
          head: ['Table', 'Seats', 'Dining area to plan', 'Smallest deck that works well'],
          rows: [
            ['Round or square', '4', 'About 10x10 ft', '12x12 ft'],
            ['Rectangular', '6', 'About 12x12 ft', '12x16 ft'],
            ['Rectangular', '8', 'About 12x14 ft', '14x16 ft'],
            ['Long table', '10', 'About 12x16 ft', '16x20 ft'],
          ],
          note: 'Planning guides only. The "smallest deck" column leaves room for a path and a BBQ beside the table. Measure your own table and chairs.',
        },
        photo: X.ptLarge, caption: 'Real Ottawa Deck Pro project: large ground-level pressure-treated deck with a dining set and a raised landing.',
      },
      {
        id: 'layout', eyebrow: 'Layout', h2: 'Where the table, BBQ and path go',
        body: ['A dining deck works when food, people and smoke all have their own route.'],
        bullets: [
          'Table close to the kitchen door, so dishes travel the shortest distance.',
          'BBQ to one side, out of the main path and, where possible, downwind of the table. Follow the grill and decking manufacturers’ guidance on clearances and heat.',
          'A clear path of about 3 ft from the door to the stairs that does not cut through the table area.',
          'A landing or wide steps so people can sit and talk while dinner cooks.',
          'Low-voltage, plug-in lights on posts and stairs for evenings.',
        ],
        photo: X.compositeGrill, caption: 'Real Ottawa Deck Pro project: composite deck with black picket railing, a privacy screen and two covered grills.',
      },
      {
        id: 'comfort', eyebrow: 'Shade and privacy', h2: 'Make it comfortable at dinner time',
        body: [
          'Ottawa summer evenings are long, and the sun is low in the west at dinner time. A west-facing table can be uncomfortable without shade.',
          'We build roofs over decks, pergolas and screened porches, so shade can be part of the deck design rather than an umbrella. A privacy screen on the neighbour side or behind the BBQ cuts the view and the wind. See [deck privacy screens](/deck-privacy-screens-ottawa).',
        ],
        photo: X.after2, caption: 'Real Ottawa Deck Pro project: new composite deck with a gazebo over a dining set.',
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What a dining deck costs in Ottawa',
        body: ['Dining decks are priced by area and material. The table below covers common dining deck sizes, deck only.'],
        table: {
          head: ['Size', 'Pressure-treated', 'Composite', 'PVC'],
          rows: [
            ['12x16 (192 sq ft)', '{deck:192:pt}', '{deck:192:composite}', '{deck:192:pvc}'],
            ['14x16 (224 sq ft)', '{deck:224:pt}', '{deck:224:composite}', '{deck:224:pvc}'],
            ['16x20 (320 sq ft)', '{deck:320:pt}', '{deck:320:composite}', '{deck:320:pvc}'],
          ],
          note: 'Installed, before tax. Railing ({r:aluminum} per linear ft for aluminum), stairs ({p-steps} per step) and footings (usually about $2,000 to $4,000 per deck) are added on top. Shade structures and privacy screens are priced in your detailed estimate.',
        },
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Decks built for eating outside', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.coveredPatio, E.twoLevelTown, X.balcony, X.hero, X.octagon, X.compositeLounge] },
    calc: { material: 'composite', length: 16, width: 14, rail: 'aluminum', stairs: 'short', title: 'Price your dining deck.', text: 'Set to a 16 x 14 ft composite deck, room for a table for eight. Change the size to fit your table and layout.' },
    reviews: ['Stephanie Grace Moneva', 'xiaomike', 'Erika Clarke'],
    faqs: [
      ['How big should a deck be for a table for six?', 'Plan about 12x12 ft for the table and chairs alone. A 12x16 ft deck leaves room for a path and a BBQ beside it.'],
      ['How big should a deck be for a table for eight?', 'Plan about 12x14 ft for the dining area. A 14x16 ft deck or larger leaves room to move around it.'],
      ['Where should the BBQ go on a deck?', 'To one side of the table, out of the main path and, where possible, downwind. Follow the grill and decking manufacturers’ guidance on clearances.'],
      ['Can you add shade over the dining area?', 'Yes. We build roofs over decks, pergolas and screened porches, planned into the deck framing.'],
      ['Composite or wood for a dining deck?', 'Both work. Composite and PVC need no staining and are easy to wipe clean after meals. Pressure-treated wood costs less up front but needs regular staining and sealing.'],
    ],
    related: [
      ['Large backyard decks', '/large-deck-ottawa', 'Room for dining and lounging.'],
      ['16x20 deck cost', '/16x20-deck-cost-ottawa', 'A deck sized for a table and a lounge.'],
      ['Deck privacy screens', '/deck-privacy-screens-ottawa', 'Block the view and the wind.'],
      ['Multi-level decks', '/multi-level-deck-ottawa', 'Separate dining and lounge levels.'],
      ['14x20 deck cost', '/post/14x20-deck-cost-ottawa', 'A 280 sq ft option.'],
      ['Deck ideas with a hot tub', '/post/deck-with-hot-tub-ottawa', 'Layouts with a hot tub.'],
    ],
    updated: '2026-11-30', schema: 'Service', serviceType: 'Outdoor dining deck construction',
    estimateHeading: 'Plan your dining deck.', estimatePhoto: E.groundWrap,
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'SEO-020', path: '/premium-fascia-and-trim-details-ottawa', status: 'published', cluster: 'D Premium', template: 'Premium design',
    title: 'Deck Fascia and Trim in Ottawa | Composite and PVC | Ottawa Deck Pro',
    desc: 'Deck fascia and trim in Ottawa: composite and PVC fascia over the rim joists, stair stringers and risers, matched or contrasting, with skirting below. Free estimate.',
    h1: 'Premium deck fascia and trim in Ottawa',
    eyebrow: 'No raw framing in sight',
    lead: 'Fascia, riser boards and trim cover the frame you would otherwise see from the yard. They are what separate a deck that looks built from one that looks finished.',
    hero: X.twoLevelWhite,
    keyword: 'deck fascia Ottawa', secondary: ['composite deck fascia', 'PVC fascia board', 'deck trim', 'deck rim joist cover'],
    answer: 'Fascia is the finish board that covers the outside of the deck frame: the rim joists, beam faces and stair stringers you would otherwise see from the yard. On a composite or PVC deck we cover them with matching or contrasting fascia, close the stairs with riser boards and finish the edge with a picture-frame border, so no pressure-treated framing shows. Fascia is fastened to allow for the seasonal movement of composite and PVC, and it is priced in your detailed estimate along with the deck.',
    sections: [
      {
        id: 'what', eyebrow: 'What it covers', h2: 'Where fascia and trim go on a deck',
        body: ['Every deck has a pressure-treated frame under the boards. Fascia and trim cover the parts of it that show.'],
        table: {
          head: ['Part', 'What covers it', 'Why it matters'],
          rows: [
            ['Rim joists', 'Fascia boards along every exposed side.', 'The most visible part of the frame from the yard.'],
            ['Beam faces', 'Fascia or skirting on raised decks.', 'On a raised deck the beam is at eye level.'],
            ['Stair stringers', 'Fascia on the outside of the stairs.', 'Ties the stairs to the deck.'],
            ['Stair risers', 'Riser boards, often with low-voltage lights.', 'Closed risers look finished and hide the frame.'],
            ['Deck edge', 'A picture-frame border board.', 'Hides cut board ends along the top edge.'],
            ['Below the rim', 'Composite, PVC or wood skirting.', 'Closes in the space under a raised deck.'],
          ],
        },
        photo: X.greyRaised, caption: 'Real Ottawa Deck Pro project: grey composite deck with black skirting, railing and stairs.',
      },
      {
        id: 'options', eyebrow: 'Looks', h2: 'Matching or contrasting fascia',
        body: [
          'Matching fascia makes the deck read as one solid shape. Contrasting fascia, usually darker, outlines the deck and the stairs and pairs well with a contrasting border on top. Either way we use fascia from the same product family as the decking where possible, so the colour and texture match.',
        ],
        bullets: [
          'Same colour as the decking: quiet and tailored.',
          'Darker than the decking: outlines the deck from the yard. See [two-tone decking](/two-tone-and-multi-colour-decking-ottawa).',
          'Fascia plus skirting in the same colour: a raised deck that looks like a solid base.',
          'Contrasting stair nosing and risers: each step reads clearly, especially at night.',
        ],
        photo: X.brownStairs, caption: 'Real Ottawa Deck Pro project: brown composite deck stairs with mitred corners and step lights.',
      },
      {
        id: 'install', eyebrow: 'How it is built', h2: 'Fascia done right',
        body: [
          'Composite and PVC move with temperature, and Ottawa swings from deep cold to summer heat. Fascia is fastened and gapped following the manufacturer’s instructions so it can move without buckling or opening at the joints.',
          'The frame behind it has to be straight. A wavy rim joist shows through any fascia, so we check and correct the rim before trimming. Corners are mitred or butted cleanly, and fascia stops short of the ground so it does not sit in water.',
        ],
        photo: X.whiteRailRaised, caption: 'Real Ottawa Deck Pro project: raised composite deck with vertical composite skirting and white aluminum railing.',
      },
      {
        id: 'cost', eyebrow: 'Planning your budget', h2: 'What fascia and trim cost',
        body: [
          'The deck is priced per sq ft: about {p:composite} for composite and {p:pvc} for PVC, installed and before tax. Fascia, riser boards and skirting are priced in your detailed estimate, because they depend on how much frame shows.',
        ],
        table: {
          head: ['Cost driver', 'Why it moves the price'],
          rows: [
            ['Deck height', 'A raised deck shows more frame, so it needs more fascia and often skirting.'],
            ['Exposed sides', 'A deck against the house shows three sides; a freestanding or wraparound deck shows more.'],
            ['Stairs', 'Each flight adds stringer fascia and risers. Stairs are {p-steps} per step.'],
            ['Contrast and borders', 'A contrasting fascia with a matching border adds cuts and blocking.'],
            ['Skirting below', 'Priced by area and material, with any access doors.'],
          ],
        },
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Finished edges we built', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.smallComposite, X.glassGrey, E.wideStairs, X.raisedStorage, X.porchStairsLit, X.wrapStairs] },
    calc: { material: 'composite', length: 16, width: 12, rail: 'aluminum', stairs: 'short', title: 'Price the deck first.', text: 'Get a starting range for the deck itself. Fascia, risers and skirting are added in your detailed estimate.' },
    reviews: ['Alix Basa', 'Daniela Diaz', 'Paige McGetchie'],
    faqs: [
      ['What is deck fascia?', 'The finish board that covers the outside of the deck frame, such as the rim joists, beams and stair stringers, so the pressure-treated framing does not show.'],
      ['Should fascia match the decking?', 'Either works. Matching fascia is quiet; a darker fascia outlines the deck and the stairs. We show both with samples at the consultation.'],
      ['Can you add fascia to an existing deck?', 'Often, yes, if the frame is straight and sound. A wavy rim joist shows through fascia, so we check it first.'],
      ['Is fascia the same as skirting?', 'No. Fascia covers the frame itself. Skirting closes in the space between the frame and the ground. Many raised decks have both. See [deck skirting](/deck-skirting-ottawa).'],
      ['Why does composite fascia need gaps?', 'Composite and PVC expand and contract with temperature. Gapping and fastening to the manufacturer’s instructions lets the fascia move without buckling.'],
    ],
    related: [
      ['Deck skirting', '/deck-skirting-ottawa', 'Close in the space below the fascia.'],
      ['Picture-frame deck borders', '/picture-frame-deck-borders-ottawa', 'The top edge of the deck.'],
      ['Two-tone decking', '/two-tone-and-multi-colour-decking-ottawa', 'Contrasting fascia and borders.'],
      ['Custom deck stairs', '/custom-deck-stairs-ottawa', 'Risers, nosing and lights.'],
      ['Modern deck design', '/modern-contemporary-deck-design-ottawa', 'Clean, finished edges.'],
      ['Deck replacement', '/deck-replacement-ottawa', 'A new deck, finished properly.'],
    ],
    updated: '2026-11-30', schema: 'Service', serviceType: 'Deck fascia and trim installation',
    estimateHeading: 'Finish every edge.', estimatePhoto: E.floatingGrey,
  },
]

/* The /resources hub: categories of guides. Items are live pages and posts, plus SEO_PAGES that are built in this build. */
/* ------------------------------------------------------------------
   Batch 2 pillar pages (owner brief Dec 1 2026). Brands confirmed by the owner (Trex, TimberTech, AZEK).
   Manufacturer warranty terms from the manufacturers' own pages, checked Dec 1 2026 (see sources). */
const TREX_DECKING: Src = ['Trex: composite decking lines and limited residential warranties (checked Dec 1 2026)', 'https://www.trex.com/products/decking/']
const TT_AZEK: Src = ['TimberTech: AZEK Advanced PVC and TimberTech Composite warranties (checked Dec 1 2026)', 'https://timbertech.com/azek-decking']
const TOWN_LINKS: Related[] = [
  ['Deck builder in Kanata', '/deck-builder-kanata', 'Walkout and raised decks, Beaverbrook to Kanata Lakes.'],
  ['Deck builder in Stittsville', '/deck-builder-stittsville', 'Our home base.'],
  ['Deck builder in Barrhaven', '/deck-builder-barrhaven', 'Decks for newer homes and townhouses.'],
  ['Deck builder in Nepean', '/deck-builder-nepean', 'Replacements in mature, shaded yards.'],
  ['Deck builder in Manotick', '/deck-builder-manotick', 'Decks near the Rideau River.'],
]
SEO_PAGES.push(
  {
    id: 'SEO-021', path: '/composite-decks-ottawa', status: 'published', cluster: 'G Materials', template: 'Material',
    title: 'Composite Decks in Ottawa | Trex & TimberTech',
    desc: 'Composite decks in Ottawa: Trex and TimberTech boards, real installed pricing, warranties, winter care and design options. Designed in 3D. Free estimate.',
    h1: 'Composite decks in Ottawa',
    eyebrow: 'Low-maintenance decking',
    lead: 'Capped composite boards from Trex and TimberTech, built on a properly engineered frame by our own crew, for a deck that never needs staining.',
    hero: X.longRailing,
    keyword: 'composite deck Ottawa', secondary: ['composite decking Ottawa', 'composite deck builder Ottawa', 'Trex deck Ottawa', 'TimberTech deck Ottawa', 'composite deck cost Ottawa'],
    answer: 'A composite deck uses boards made from a mix of wood fibre and plastic, protected by a hard outer shell called a cap. The cap resists fading, staining and moisture, so the deck never needs sanding, staining or sealing. In Ottawa, a composite deck costs about {p:composite} per sq ft installed, before tax, and the leading lines carry manufacturer warranties of 25 to 50 years.',
    sections: [
      {
        id: 'cost', eyebrow: 'Pricing', h2: 'What a composite deck costs in Ottawa',
        body: [
          'Our installed price for composite decking is about {p:composite} per sq ft before tax, the same range our calculator uses. Where a project lands in that range depends on the board line, the height of the deck, borders and stairs. Railing, stairs and footings are priced on top.',
          'Two illustrations from our pricing, not past project budgets: a 16x20 ft composite deck (320 sq ft) comes to about {deck:320:composite} for the deck surface. Add 40 ft of aluminum railing at {rail:40:aluminum} and a short set of steps at {steps:4}. Footings usually add about $2,000 to $4,000 per deck.',
        ],
        table: {
          head: ['Item', 'Installed, before tax'],
          rows: [
            ['Composite decking', '{p:composite} per sq ft'],
            ['Aluminum railing', '{r:aluminum} per linear ft'],
            ['Glass railing', '{r:glass} per linear ft'],
            ['Stairs', '{p-steps} per step'],
            ['Footings', 'Usually about $2,000 to $4,000 per deck'],
          ],
          note: 'For the price of a specific size, see our [16x20 deck cost](/16x20-deck-cost-ottawa) and [composite deck cost per square foot](/post/composite-deck-cost-per-square-foot-ottawa) guides.',
        },
      },
      {
        id: 'brands', eyebrow: 'Brands we install', h2: 'Trex and TimberTech composite, and what their warranties cover',
        body: [
          'We install Trex and TimberTech composite, among other brands, and show you samples side by side at the consultation. Both make several lines at different price points, and the warranty grows with the line.',
        ],
        bullets: [
          'Trex Enhance: 25-year limited residential warranty, per Trex.',
          'Trex Select: 35-year limited residential warranty, per Trex.',
          'Trex Transcend and Transcend Lineage: 50-year limited residential warranty, per Trex.',
          'TimberTech Composite: lines with 25- and 30-year product, fade and stain limited warranties, per TimberTech.',
          'On top of the manufacturer warranty, our own workmanship is covered for 5 years.',
        ],
        photo: X.greyRaised, caption: 'Real Ottawa Deck Pro project: grey composite deck with black skirting, railing and stairs.',
      },
      {
        id: 'winter', eyebrow: 'Built for Ottawa', h2: 'Why composite suits Ottawa winters',
        body: [
          'Ottawa decks sit under snow for months and then go through spring thaw, rain and summer sun. Wood boards absorb that moisture, then crack, cup and need restaining. A capped composite board keeps water out of the surface, so it does not need sealing before winter or sanding in spring.',
          'The boards are only half the story. The frame underneath is still lumber, and in a freeze-thaw climate its footings and spacing decide how long the deck lasts. Composite needs the joist spacing its manufacturer specifies, and the footings have to sit below frost. That is why we plan the framing in the drawings, and why we prefer helical piles where the site suits them.',
        ],
        bullets: [
          'Cleaning: Trex recommends a rinse and mild dish soap with warm water, mainly to keep the surface from getting slippery.',
          'Snow: follow your board maker\'s care guide for shovels and ice melt before the first storm.',
          'Compare materials in our guide to the [best deck material for Ottawa winters](/post/best-deck-material-ottawa-winters).',
        ],
      },
      {
        id: 'compare', eyebrow: 'Composite, PVC or wood', h2: 'How composite compares',
        body: ['Composite sits between pressure-treated wood and PVC on price, and needs far less upkeep than wood.'],
        table: {
          head: ['', 'Pressure-treated', 'Composite', 'PVC'],
          rows: [
            ['Installed price per sq ft', '{p:pt}', '{p:composite}', '{p:pvc}'],
            ['Staining or sealing', 'Every few years', 'Never', 'Never'],
            ['Wood fibre in the board', 'All wood', 'Yes, under a cap', 'None'],
            ['Manufacturer warranty', 'Not applicable', '25 to 50 years by line', 'Up to lifetime by line'],
          ],
          note: 'Still deciding? Read [composite vs wood decking](/post/composite-vs-wood-decking-for-ottawa-homeowners-which-is-the-right-choice) or see our [PVC decks](/pvc-decks-ottawa) page.',
        },
      },
      {
        id: 'design', eyebrow: 'Design options', h2: 'Make it look custom',
        body: [
          'Composite takes the same design details as any premium deck: [picture-frame borders](/picture-frame-deck-borders-ottawa), [custom stairs](/custom-deck-stairs-ottawa) with riser lights, [skirting](/deck-skirting-ottawa) and [privacy screens](/deck-privacy-screens-ottawa). Every one is drawn into your 3D design, so you see it before we build.',
        ],
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Composite decks we built', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo.', photos: [X.glassGrey, X.wrapStairs, X.twoLevelWhite, X.smallComposite, X.raisedStorage, E.backyardBlack] },
    designVsBuilt: true,
    calc: { material: 'composite', length: 16, width: 20, rail: 'aluminum', stairs: 'short', title: 'Price a composite deck.', text: 'Set to a 16 x 20 ft composite deck with aluminum railing and a few steps. Change the size or compare with PVC and wood in one tap.' },
    reviews: ['Joey Eid', 'jaydentkk', 'Paige McGetchie'],
    faqs: [
      ['How much does a composite deck cost in Ottawa?', 'About {p:composite} per sq ft installed, before tax. Railing, stairs and footings are extra. As an illustration, a 16x20 ft deck surface comes to about {deck:320:composite}.'],
      ['Which composite brands do you install?', 'We install Trex and TimberTech composite, and other brands too, including Fiberon and Deckorators. We bring samples to the consultation so you can compare colours and textures.'],
      ['How long does a composite deck last?', 'The boards carry manufacturer warranties of 25 to 50 years depending on the line. How long the whole deck lasts also depends on the framing and footings, which is why we design those in detail. See [how long a composite deck lasts](/post/how-long-does-a-composite-deck-last-ottawa).'],
      ['Does composite need maintenance?', 'No staining or sealing. A rinse and a wash with mild soap and warm water keeps it clean, as Trex recommends.'],
      ['Is composite or PVC better?', 'Composite costs less and suits most decks. PVC has no wood fibre at all, so it is the stronger choice for fully shaded decks, around hot tubs and pools and near water. See [PVC decks](/pvc-decks-ottawa).'],
      ['Do you install composite decks outside Ottawa proper?', 'Yes. We build across Ottawa and nearby communities, including [Kanata](/deck-builder-kanata), [Stittsville](/deck-builder-stittsville), [Barrhaven](/deck-builder-barrhaven), [Nepean](/deck-builder-nepean) and [Manotick](/deck-builder-manotick).'],
    ],
    related: [
      ...TOWN_LINKS,
      ['PVC decks in Ottawa', '/pvc-decks-ottawa', 'No wood fibre, longest warranties.'],
      ['Composite deck cost per sq ft', '/post/composite-deck-cost-per-square-foot-ottawa', 'Composite pricing in detail.'],
    ],
    sources: [TREX_DECKING, TT_AZEK],
    updated: '2026-12-01', schema: 'Service', serviceType: 'Composite deck construction',
    estimateHeading: 'Plan your composite deck.', estimatePhoto: X.evening,
  },
  {
    id: 'SEO-022', path: '/pvc-decks-ottawa', status: 'published', cluster: 'G Materials', template: 'Material',
    title: 'PVC Decks in Ottawa | TimberTech AZEK & Trex',
    desc: 'PVC decks in Ottawa: TimberTech AZEK and Trex PVC boards with no wood fibre, long warranties and real installed pricing. Curved PVC too. Free estimate.',
    h1: 'PVC decks in Ottawa',
    eyebrow: 'Premium decking',
    lead: 'Boards with no wood fibre at all, for decks in deep shade, around hot tubs and pools and near water, installed by our own crew.',
    hero: X.secondStoreyGlass,
    keyword: 'PVC deck Ottawa', secondary: ['PVC decking Ottawa', 'AZEK deck Ottawa', 'TimberTech AZEK Ottawa', 'PVC vs composite decking', 'curved PVC deck'],
    answer: 'PVC decking is made entirely of synthetic material, with no wood fibre, so there is nothing in the board to absorb water or feed mould. It never needs staining, it is the most moisture-resistant decking we install, and premium PVC lines carry the longest manufacturer warranties. In Ottawa, a PVC deck costs about {p:pvc} per sq ft installed, before tax.',
    sections: [
      {
        id: 'why', eyebrow: 'Why PVC', h2: 'Where PVC earns its price',
        body: [
          'PVC costs more than composite, so it is worth it where moisture is the main enemy. Because there is no wood in the board, there is nothing to swell, rot or grow mould inside it.',
        ],
        bullets: [
          'Decks in full shade under mature trees, where boards stay damp.',
          'Around hot tubs and pools, with constant splashing. See [decks with hot tubs](/post/deck-with-hot-tub-ottawa).',
          'Near the water, on lakes and along the Rideau.',
          'Curved designs: we bend PVC boards on site with a heat-bending machine for curved edges and curved stairs.',
        ],
        photo: X.greyWater, caption: 'Real Ottawa Deck Pro project: grey deck with black railing overlooking the water.',
      },
      {
        id: 'cost', eyebrow: 'Pricing', h2: 'What a PVC deck costs in Ottawa',
        body: [
          'Our installed price for PVC decking is about {p:pvc} per sq ft before tax, compared with {p:composite} for composite. Railing, stairs and footings are priced on top, the same as any deck.',
          'As an illustration from our pricing, not a past project budget: a 16x20 ft PVC deck surface comes to about {deck:320:pvc}, against {deck:320:composite} in composite. Over the life of the deck, weigh that difference against never staining and the longer warranty.',
        ],
        table: {
          head: ['Item', 'Installed, before tax'],
          rows: [
            ['PVC decking', '{p:pvc} per sq ft'],
            ['Glass railing', '{r:glass} per linear ft'],
            ['Aluminum railing', '{r:aluminum} per linear ft'],
            ['Stairs', '{p-steps} per step'],
            ['Footings', 'Usually about $2,000 to $4,000 per deck'],
          ],
        },
      },
      {
        id: 'brands', eyebrow: 'Brands and warranties', h2: 'TimberTech AZEK and Trex PVC',
        body: [
          'We install TimberTech AZEK Advanced PVC and Trex boards, and we bring samples to your consultation. Warranty terms come from the manufacturers and depend on the line.',
        ],
        bullets: [
          'TimberTech AZEK Advanced PVC: Limited Lifetime Product Warranty and a 50-year fade and stain limited warranty, per TimberTech.',
          'Trex Refuge Pro, Trex\'s PVC line: 50-year limited residential warranty, per Trex.',
          'Our own workmanship: 5-year warranty on top of the manufacturer\'s.',
        ],
      },
      {
        id: 'winter', eyebrow: 'Built for Ottawa', h2: 'PVC through an Ottawa winter',
        body: [
          'Snow, meltwater and freeze-thaw are hard on anything that holds moisture. PVC boards do not absorb water, so they do not need sealing before winter. As with composite, the frame and footings underneath do the real structural work, so we design them to the board maker\'s spacing and below frost, often on helical piles.',
          'Before the first snowfall, check your board maker\'s care guide for shovels and ice melt. Read more in [best deck material for Ottawa winters](/post/best-deck-material-ottawa-winters).',
        ],
      },
      {
        id: 'compare', eyebrow: 'PVC or composite', h2: 'PVC vs composite at a glance',
        body: ['Both never need staining. The difference is what the board is made of, and what that costs.'],
        table: {
          head: ['', 'Composite', 'PVC'],
          rows: [
            ['Installed price per sq ft', '{p:composite}', '{p:pvc}'],
            ['What the board is made of', 'Wood fibre and plastic, under a cap', 'Fully synthetic, no wood fibre'],
            ['Best for', 'Most backyard decks', 'Shade, water, hot tubs, pools, curves'],
            ['Staining or sealing', 'Never', 'Never'],
          ],
          note: 'See our [composite decks](/composite-decks-ottawa) page for the composite side.',
        },
      },
    ],
    gallery: { eyebrow: 'Recent projects', h2: 'Premium decks we built', sub: 'Real Ottawa Deck Pro projects. Captions describe only what is in the photo. Ask to see PVC samples at your consultation.', photos: [X.aerialDeck, X.luxuryCovered, X.riserLights, X.elevatedPrivacy, X.whiteRailRaised, E.diamondAerial] },
    calc: { material: 'pvc', length: 16, width: 20, rail: 'glass', stairs: 'short', title: 'Price a PVC deck.', text: 'Set to a 16 x 20 ft PVC deck with glass railing and a few steps. Change the size, or switch to composite to compare.' },
    reviews: ['cassius miron', 'lala tahir', 'Grayce Trebinskie'],
    faqs: [
      ['How much does a PVC deck cost in Ottawa?', 'About {p:pvc} per sq ft installed, before tax, plus railing, stairs and footings. A 16x20 ft PVC deck surface comes to about {deck:320:pvc} as an illustration.'],
      ['Which PVC brands do you install?', 'We install TimberTech AZEK Advanced PVC and Trex, and we can work with other brands. We show samples side by side at the consultation.'],
      ['Is PVC worth it over composite?', 'Where moisture is the main problem, yes: full shade, hot tubs, pools and waterfront decks. For a sunny, open backyard, composite usually gives you most of the benefit for less.'],
      ['Can you build a curved PVC deck?', 'Yes. We heat-bend PVC boards on site with a dedicated machine for curved edges and curved stairs.'],
      ['How long is the warranty on PVC decking?', 'It depends on the line. TimberTech lists a Limited Lifetime Product Warranty and a 50-year fade and stain warranty on AZEK Advanced PVC. Our own workmanship carries a 5-year warranty.'],
      ['Do you build PVC decks in my area?', 'Yes, across Ottawa, including [Kanata](/deck-builder-kanata), [Stittsville](/deck-builder-stittsville), [Barrhaven](/deck-builder-barrhaven), [Nepean](/deck-builder-nepean) and [Manotick](/deck-builder-manotick).'],
    ],
    related: [
      ...TOWN_LINKS,
      ['Composite decks in Ottawa', '/composite-decks-ottawa', 'The lower-cost low-maintenance option.'],
      ['Luxury deck construction', '/luxury-deck-ottawa', 'Premium details, planned in 3D.'],
    ],
    sources: [TT_AZEK, TREX_DECKING],
    updated: '2026-12-01', schema: 'Service', serviceType: 'PVC deck construction',
    estimateHeading: 'Plan your PVC deck.', estimatePhoto: X.porchStairsLit,
  },
)

export type HubItem = [string, string, string]
export const HUB: { id: string; title: string; text: string; items: HubItem[] }[] = [
  { id: 'pricing', title: 'Deck pricing and budgeting', text: 'What decks, railings and stairs cost in Ottawa, from the same pricing as our calculator.', items: [
    ['Deck cost calculator', '/decks#calculator', 'Instant preliminary pricing'],
    ['How much does it cost to build a deck in Ottawa?', '/post/deck-cost-ottawa', 'The full pricing guide'],
    ['Composite deck cost per sq ft', '/post/composite-deck-cost-per-square-foot-ottawa', 'Composite in detail'],
    ['Aluminum railing cost', '/post/aluminum-railing-cost-ottawa', 'Railing prices per foot'],
    ['How much should you budget for a deck?', '/post/how-much-should-you-budget-for-deck-building-in-ottawa', 'Setting a budget'],
    ['Can you build a deck for $5,000?', '/post/can-you-build-a-deck-for-5000-ottawa', 'What a small budget buys'],
    ['Deck estimate: what to expect', '/post/deck-estimate-ottawa', 'How our estimates work'],
    ['What a $40,000 deck looks like', '/40k-deck-ottawa', 'Sizes and sample budgets'],
    ['What a $50,000 deck looks like', '/50k-deck-ottawa', 'Sizes and sample budgets'],
    ['What a $60,000 deck looks like', '/60k-deck-ottawa', 'Sizes and sample budgets'],
    ['What a $75,000 deck looks like', '/75k-deck-ottawa', 'Sizes and sample budgets'],
    ['What a $100,000 deck looks like', '/100k-deck-ottawa', 'A full outdoor transformation'],
  ] },
  { id: 'sizes', title: 'Deck sizes and layouts', text: 'Prices and layouts for common deck sizes.', items: [
    ['16x20 deck cost', '/16x20-deck-cost-ottawa', '320 sq ft'],
    ['12x20 wood deck cost', '/post/12x20-wood-deck-cost-ottawa', '240 sq ft'],
    ['12x24 deck cost', '/post/12x24-deck-cost-ottawa', '288 sq ft'],
    ['14x20 deck cost', '/post/14x20-deck-cost-ottawa', '280 sq ft'],
    ['20x20 deck cost', '/post/20x20-deck-cost-ottawa', '400 sq ft'],
  ] },
  { id: 'types', title: 'Deck types', text: 'Raised, multi-level and custom decks.', items: [
    ['Composite decks in Ottawa', '/composite-decks-ottawa', 'Trex and TimberTech composite'],
    ['PVC decks in Ottawa', '/pvc-decks-ottawa', 'TimberTech AZEK and Trex PVC'],
    ['Elevated and second-storey decks', '/elevated-deck-ottawa', 'Decks above a walkout or a raised floor'],
    ['Multi-level decks', '/multi-level-deck-ottawa', 'Two or more levels joined by steps'],
    ['Walkout basement decks', '/walkout-basement-deck-ottawa', 'An upper deck and a usable space below'],
    ['Luxury deck construction', '/luxury-deck-ottawa', 'Premium materials and details'],
    ['Large backyard decks', '/large-deck-ottawa', '400 sq ft and up, planned in zones'],
    ['Custom decks', '/decks', 'Materials and how we build'],
    ['Backyard makeovers', '/backyard-makeover', 'Deck, privacy and landscaping together'],
  ] },
  { id: 'finishing', title: 'Railings, stairs and finishing', text: 'Guards, stairs, privacy walls, skirting and borders.', items: [
    ['Deck privacy screens', '/deck-privacy-screens-ottawa', 'Aluminum and PVC privacy walls'],
    ['Custom deck stairs', '/custom-deck-stairs-ottawa', 'Wide, wraparound and lit stairs'],
    ['Deck skirting', '/deck-skirting-ottawa', 'Close in the space under the deck'],
    ['Picture-frame deck borders', '/picture-frame-deck-borders-ottawa', 'The finishing border'],
    ['Deck fascia and trim', '/premium-fascia-and-trim-details-ottawa', 'Cover the frame, finish every edge'],
    ['Railings', '/railings', 'Aluminum and glass collections'],
    ['Glass vs aluminum railing', '/post/glass-vs-aluminum-railing-ottawa', 'Which suits your deck'],
    ['Deck railing height code in Ontario', '/post/deck-railing-height-code-ontario-ottawa', 'Guard heights and stairs'],
  ] },
  { id: 'design', title: 'Design ideas', text: 'Styles, colours and layouts for your deck.', items: [
    ['Modern deck design', '/modern-contemporary-deck-design-ottawa', 'Clean lines, black and glass'],
    ['Two-tone and multi-colour decking', '/two-tone-and-multi-colour-decking-ottawa', 'Borders, nosing and inlays'],
    ['Outdoor dining decks', '/outdoor-dining-deck-ottawa', 'Sized around the table'],
  ] },
  { id: 'replacement', title: 'Deck replacement and renovation', text: 'Replace, resurface, repair or refinish.', items: [
    ['Deck replacement', '/deck-replacement-ottawa', 'Remove and rebuild'],
    ['Deck repair in Kanata', '/deck-repair-kanata', 'Repairs and rebuilds'],
    ['Deck staining', '/staining', 'Sanding, staining and sealing'],
    ['From pressure-treated to composite', '/post/transforming-almonte-backyards-from-old-pressure-treated-wood-to-stunning-low-maintenance-composite', 'An Almonte example'],
  ] },
  { id: 'materials', title: 'Materials', text: 'Wood, composite and PVC compared.', items: [
    ['Composite vs wood decking', '/post/composite-vs-wood-decking-for-ottawa-homeowners-which-is-the-right-choice', 'Pros and cons'],
    ['Best deck material for Ottawa winters', '/post/best-deck-material-ottawa-winters', 'Built for freeze and thaw'],
    ['Maintenance-free composite decks', '/post/maintenance-free-composite-decks-for-golfers-ottawa', 'Low-upkeep options'],
  ] },
  { id: 'planning', title: 'Permits and planning', text: 'Permits, timing and avoiding mistakes.', items: [
    ['Do I need a deck permit in Ottawa?', '/post/deck-permit-ottawa', 'The permit rules'],
    ['Best time to build a deck in Ottawa', '/post/best-time-to-build-a-deck-ottawa', 'Booking and seasons'],
    ['Can you build a deck in winter?', '/post/winter-deck-building-ottawa', 'Winter construction'],
    ['5 deck building mistakes to avoid', '/post/deck-building-mistakes-ottawa', 'What goes wrong'],
    ['Deck ideas with a hot tub', '/post/deck-with-hot-tub-ottawa', 'Hot tub layouts'],
    ['Benefits of a custom deck', '/post/top-5-benefits-of-custom-deck-building-for-ottawa-homeowners', 'Why custom'],
    ['FAQ', '/faq', 'Hundreds of answers'],
  ] },
  { id: 'commercial', title: 'Commercial deck construction', text: 'Condominiums, multi-unit and commercial properties.', items: [
    ['Commercial deck construction', '/commercial-deck-construction', 'Our commercial division'],
  ] },
  { id: 'wellness', title: 'Outdoor wellness', text: 'Saunas, cold plunges and retreats.', items: [
    ['Outdoor wellness retreats', '/wellness', 'Our wellness division'],
    ['Retreat configurator', '/wellness/retreat-configurator', 'Design your retreat in 3D'],
  ] },
  { id: 'projects', title: 'Projects and reviews', text: 'Real work and real customers.', items: [
    ['Project gallery', '/gallery', 'Completed projects'],
    ['Customer reviews', '/reviews', 'What our clients say'],
    ['Service areas', '/service-areas', 'Where we work'],
  ] },
]
export const HUB_PAGE = {
  id: 'SEO-HUB', path: '/resources', status: 'published' as 'draft' | 'published',
  title: 'Deck Resources and Planning Guides for Ottawa | Ottawa Deck Pro',
  desc: 'Deck pricing, sizes, types, railings, replacement, permits and planning guides for Ottawa homeowners, from the Ottawa Deck Pro team.',
  h1: 'Resources and planning guides',
  lead: 'Everything we have written to help Ottawa homeowners plan a deck: real pricing, sizes, deck types, railings and privacy, replacement, permits and timing.',
  updated: '2026-11-29',
}
