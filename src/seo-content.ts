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
   Facts: only seo/OWNER-ANSWERS.md, src/site.ts and content/collections/*. No certification claims. */
import { PHOTOS, type Photo } from './site'

export type Src = [string, string] // label, url
export type Section = { id: string; eyebrow?: string; h2: string; body: string[]; bullets?: string[]; table?: { head: string[]; rows: string[][]; note?: string }; photo?: Photo; caption?: string }
export type Related = [string, string, string] // label, href, one line
export type SeoPage = {
  id: string
  path: string
  status: 'published' | 'published'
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
]

/* The /resources hub: categories of guides. Items are live pages and posts, plus SEO_PAGES that are built in this build. */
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
  ] },
  { id: 'sizes', title: 'Deck sizes and layouts', text: 'Prices and layouts for common deck sizes.', items: [
    ['16x20 deck cost', '/16x20-deck-cost-ottawa', '320 sq ft'],
    ['12x20 wood deck cost', '/post/12x20-wood-deck-cost-ottawa', '240 sq ft'],
    ['12x24 deck cost', '/post/12x24-deck-cost-ottawa', '288 sq ft'],
    ['14x20 deck cost', '/post/14x20-deck-cost-ottawa', '280 sq ft'],
    ['20x20 deck cost', '/post/20x20-deck-cost-ottawa', '400 sq ft'],
  ] },
  { id: 'types', title: 'Deck types', text: 'Raised, multi-level and custom decks.', items: [
    ['Elevated and second-storey decks', '/elevated-deck-ottawa', 'Decks above a walkout or a raised floor'],
    ['Multi-level decks', '/multi-level-deck-ottawa', 'Two or more levels joined by steps'],
    ['Custom decks', '/decks', 'Materials and how we build'],
    ['Backyard makeovers', '/backyard-makeover', 'Deck, privacy and landscaping together'],
  ] },
  { id: 'finishing', title: 'Railings, stairs and privacy', text: 'Guards, stairs and privacy walls.', items: [
    ['Deck privacy screens', '/deck-privacy-screens-ottawa', 'Aluminum and PVC privacy walls'],
    ['Railings', '/railings', 'Aluminum and glass collections'],
    ['Glass vs aluminum railing', '/post/glass-vs-aluminum-railing-ottawa', 'Which suits your deck'],
    ['Deck railing height code in Ontario', '/post/deck-railing-height-code-ontario-ottawa', 'Guard heights and stairs'],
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
