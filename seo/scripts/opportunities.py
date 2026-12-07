#!/usr/bin/env python3
"""Builds seo/registry/opportunities.csv: the proposed-page database.
Every row is a topic, not a promise to publish. Rules applied here:
- skip anything an existing page or blog post already answers (OVERLAP map -> action 'improve existing')
- one URL per search intent (synonyms are keywords on one page, never separate URLs)
- dimension and square-footage variants with the same intent are merged
- topics that depend on a service or product we have not verified are flagged 'verify' and can't be built until confirmed
Priority score (higher = sooner): commercial value + premium fit + gap size + readiness (photos/data we already have)."""
import csv, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
EXIST = {r['url'] for r in json.load(open(os.path.join(ROOT, 'seo', 'registry', 'existing-pages.json')))}

# existing pages that already own an intent (new page would cannibalize -> improve instead)
OVERLAP = {
    '12x20': '/post/12x20-wood-deck-cost-ottawa', '12x24': '/post/12x24-deck-cost-ottawa', '14x20': '/post/14x20-deck-cost-ottawa', '20x20': '/post/20x20-deck-cost-ottawa',
    'deck cost ottawa': '/post/deck-cost-ottawa', 'composite deck cost': '/post/composite-deck-cost-per-square-foot-ottawa',
    'aluminum railing cost': '/post/aluminum-railing-cost-ottawa', 'deck permit': '/post/deck-permit-ottawa', 'railing height': '/post/deck-railing-height-code-ontario-ottawa',
    'hot tub deck': '/post/deck-with-hot-tub-ottawa', 'glass vs aluminum': '/post/glass-vs-aluminum-railing-ottawa', 'composite vs wood': '/post/composite-vs-wood-decking-for-ottawa-homeowners-which-is-the-right-choice',
    'deck mistakes': '/post/deck-building-mistakes-ottawa', 'best time': '/post/best-time-to-build-a-deck-ottawa', 'winter building': '/post/winter-deck-building-ottawa',
    'deck estimate': '/post/deck-estimate-ottawa', '5000 deck': '/post/can-you-build-a-deck-for-5000-ottawa', 'budget': '/post/how-much-should-you-budget-for-deck-building-in-ottawa',
    'winter material': '/post/best-deck-material-ottawa-winters',
}
rows = []

# Owner answers, Nov 29 2026 (seo/OWNER-ANSWERS.md). Each rule clears a verify flag and carries the
# limit the owner set into notes, so the page is built within it. Returns (verify, extra_note, ready_override, action).
def owner_answers(title, slug, verify):
    t = title.lower()
    if not verify: return verify, '', None, None
    if 'harvia' in t or 'dundalk' in t:
        return '', 'Owner Q11: we custom-build saunas with heaters from reputable brands; never claim a brand installer page', None, 'rejected'
    if verify.startswith('confirm roof/pergola'):
        return '', 'Owner Q1: roofs, pergolas, screened porches, three-season rooms confirmed', 2, None
    if verify.startswith('confirm rooftop'):
        return '', 'Owner Q2: rooftop confirmed; say "engineering included", never claim an in-house engineer or P.Eng until confirmed', None, None
    if verify.startswith('confirm we install') and 'brand' not in verify:
        return '', 'Owner Q3: "we install X" only; never certified, partner or authorized installer', 2, None
    if verify.startswith('confirm who does electrical'):
        return '', 'Owner Q4: low-voltage plug-in lighting only; never claim panel work or licensed electrician services', 2, None
    if verify.startswith('confirm under-deck'):
        return '', 'Owner Q5: Trex RainEscape, done many times', 2, None
    if 'footing' in verify:
        return '', 'Owner Q6: concrete and helical piles; we prefer helical piles', 2, None
    if 'curved' in verify:
        return '', 'Owner Q7: curved PVC (heat-bending machine), curved stairs, any custom design', 2, None
    if verify == 'pricing not in pricing.json yet':
        if 'stairs' in slug: return '', 'Owner Q8: stairs $250 to $700 per step (material, picture frame or waterfall style)', 3, None
        if any(x in slug for x in ['privacy', 'skirting', 'lighting', 'resurfacing']):
            return '', 'Owner Q8: we do this; cost factors only, no dollar figures until owner gives ranges', 2, None
        return verify, '', None, None   # commercial and expansion pricing: not answered
    if verify.startswith('confirm') and 'is served' in verify:
        return '', 'Owner Q9: area served; page still needs real local detail, not a city swap', None, None
    if verify.startswith('confirm commercial'):
        if 'balcony' in t: return 'confirm condo balcony scope (concrete balconies are not decking)', '', None, None
        return '', 'Owner Q10: multi-unit up to 30 decks per job, seniors communities (30 to 40 patios), commercial railing, restaurant patios, any commercial decking; name no clients', 2, None
    if verify == 'wellness prices from configurator only':
        return '', 'Wellness prices from the configurator only', 2, None
    if verify.startswith('financing'):
        return '', 'Owner Q12: no direct financing; can work with a financing partner; no partner named, no rates or terms', None, None
    if verify.startswith('cite City of Ottawa'):
        return '', 'Cite City of Ottawa / Ontario Building Code with date at build time', 2, None
    if verify == 'use current manufacturer data':
        return '', 'Use current manufacturer data, checked at build time', 2, None
    return verify, '', None, None   # still open: case studies, kitchens/fireplaces, permit sources, commercial and expansion prices

def add(cluster, title, slug, kw, intent, template, commercial, premium, gap, ready, verify='', overlap='', calc='', notes='', action='new page'):
    verify, extra, ready_o, action_o = owner_answers(title, slug, verify)
    if extra: notes = (notes + '; ' if notes else '') + extra
    if ready_o is not None: ready = max(ready, ready_o)
    if action_o: action = action_o
    url = '/' + slug
    if url in EXIST: action, overlap = 'improve existing', overlap or url
    score = commercial * 3 + premium * 2 + gap * 2 + ready * 2 - (3 if verify else 0) - (4 if action != 'new page' else 0)
    rows.append(dict(id='', cluster=cluster, title=title, proposed_url=url, production_url='https://www.ottawadeckpro.ca' + url,
        primary_keyword=kw, intent=intent, template=template, commercial_relevance='HML'[3 - commercial] if commercial in (1, 2, 3) else 'L',
        action=action, overlaps=overlap, verify_before_build=verify, calculator=calc, notes=notes, score=score,
        status='proposed', priority='', phase='', _tie=(premium, commercial)))

H, M, L = 3, 2, 1
# ---------- A. General construction (types) ----------
A = [('Ground-level deck', 'ground-level-deck-ottawa', 'ground level deck Ottawa', 2, 2, 3), ('Freestanding deck', 'freestanding-deck-ottawa', 'freestanding deck Ottawa', 2, 3, 2),
     ('Floating deck', 'floating-deck-ottawa', 'floating deck Ottawa', 2, 3, 2), ('Elevated and second-storey deck', 'elevated-deck-ottawa', 'elevated deck Ottawa', 3, 3, 3),
     ('Multi-level deck', 'multi-level-deck-ottawa', 'multi level deck Ottawa', 3, 3, 3),
     ('Wraparound deck', 'wraparound-deck-ottawa', 'wraparound deck Ottawa', 3, 3, 2), ('Walkout basement deck', 'walkout-basement-deck-ottawa', 'walkout basement deck Ottawa', 3, 3, 2),
     ('Large backyard deck', 'large-deck-ottawa', 'large deck builder Ottawa', 3, 3, 2), ('Small backyard deck', 'small-backyard-deck-ottawa', 'small deck Ottawa', 2, 3, 2),
     ('Townhouse deck', 'townhouse-deck-ottawa', 'townhouse deck Ottawa', 2, 3, 2), ('Deck for a new build home', 'new-home-deck-ottawa', 'deck for new house Ottawa', 3, 3, 1),
     ('Deck for an older home', 'older-home-deck-ottawa', 'deck for older home Ottawa', 2, 2, 1), ('Deck on a sloped yard', 'sloped-yard-deck-ottawa', 'deck on slope Ottawa', 3, 3, 1),
     ('Deck for a narrow lot', 'narrow-lot-deck-ottawa', 'narrow backyard deck Ottawa', 2, 3, 1), ('Custom deck design and build', 'custom-deck-ottawa', 'custom deck builder Ottawa', 3, 3, 3),
     ('Luxury deck construction', 'luxury-deck-ottawa', 'luxury deck Ottawa', 3, 3, 3), ('Split-level deck', 'split-level-deck-ottawa', 'split level deck Ottawa', 2, 3, 2),
     ('Platform deck', 'platform-deck-ottawa', 'platform deck Ottawa', 1, 2, 2), ('Estate property deck', 'estate-deck-ottawa', 'estate home deck Ottawa', 3, 3, 1),
     ('Attached deck', 'attached-deck-ottawa', 'attached deck ledger Ottawa', 1, 2, 2), ('Front porch deck', 'front-porch-deck-ottawa', 'front porch deck Ottawa', 2, 2, 2)]
for t, s, k, c, g, r in A: add('A General construction', t + ' in Ottawa', s, k, 'commercial', 'Residential service', c, 3 if c == 3 else 2, g, r, calc='default')
add('A General construction', 'Custom deck design and build (owned by /decks)', 'decks', 'custom deck builder Ottawa', 'commercial', 'Residential service', 3, 3, 0, 3, action='improve existing', overlap='/decks', notes='Do not create a competing custom-deck page; strengthen /decks')
# ---------- B. Dimensions (merged where intent is the same) ----------
dims = ['10x10', '10x12', '10x16', '12x12', '12x14', '12x16', '12x18', '14x14', '14x16', '14x18', '14x24', '16x16', '16x20', '16x24', '18x20', '18x24', '20x24', '20x30', '24x24', '24x30', '30x30']
for d in dims:
    a, b = map(int, d.split('x'))
    add('B Dimensions', f'{d} deck cost in Ottawa ({a*b} sq ft)', f'{d}-deck-cost-ottawa', f'{d} deck cost', 'commercial-research', 'Dimension pricing', 3 if a*b >= 200 else 2, 2, 3, 3,
        calc=f'preset {a}x{b}', notes='Pricing only from pricing.json; layout and furniture guidance unique per size')
for d in ['12x20', '12x24', '14x20', '20x20']:
    add('B Dimensions', f'{d} deck cost in Ottawa', f'post/{OVERLAP[d].split("/post/")[1]}', f'{d} deck cost', 'commercial-research', 'Dimension pricing', 3, 2, 0, 3,
        overlap=OVERLAP[d], calc=f'add preset {d}', action='improve existing', notes='Existing blog owns this intent: add preset calculator + form, do not create a second URL')
add('B Dimensions', 'Deck sizes guide: what fits 100 to 1,000 sq ft', 'deck-size-guide-ottawa', 'what size deck do I need', 'informational', 'Educational', 2, 2, 3, 3, calc='default',
    notes='One guide replaces separate 100/150/200...1000 sq ft pages (same intent as dimension pages)')
add('B Dimensions', 'Deck size and furniture layout planner', 'deck-furniture-layout-ottawa', 'deck size for dining table', 'informational', 'Educational', 2, 2, 3, 2)
# ---------- C. Pricing and budgeting ----------
C = [('Pressure-treated deck cost', 'pressure-treated-deck-cost-ottawa', 'pressure treated deck cost Ottawa', 'pt'), ('Cedar deck cost', 'cedar-deck-cost-ottawa', 'cedar deck cost Ottawa', 'cedar'),
     ('PVC deck cost', 'pvc-deck-cost-ottawa', 'PVC deck cost Ottawa', 'pvc'), ('Elevated deck cost', 'elevated-deck-cost-ottawa', 'elevated deck cost', ''), ('Multi-level deck cost', 'multi-level-deck-cost-ottawa', 'multi level deck cost', ''),
     ('Deck replacement cost', 'deck-replacement-cost-ottawa', 'deck replacement cost Ottawa', ''), ('Deck resurfacing cost', 'deck-resurfacing-cost-ottawa', 'deck resurfacing cost', ''),
     ('Deck stairs cost', 'deck-stairs-cost-ottawa', 'deck stairs cost', ''), ('Glass railing cost', 'glass-railing-cost-ottawa', 'glass railing cost Ottawa', ''),
     ('Privacy screen cost', 'deck-privacy-screen-cost-ottawa', 'deck privacy wall cost', ''), ('Deck skirting cost', 'deck-skirting-cost-ottawa', 'deck skirting cost', ''),
     ('Deck expansion cost', 'deck-expansion-cost-ottawa', 'extend deck cost', ''), ('Pool deck cost', 'pool-deck-cost-ottawa', 'pool deck cost Ottawa', ''),
     ('Deck lighting cost', 'deck-lighting-cost-ottawa', 'deck lighting cost', ''), ('Luxury deck cost', 'luxury-deck-cost-ottawa', 'luxury deck cost', ''),
     ('Commercial deck construction cost', 'commercial-deck-cost-ottawa', 'commercial deck cost', ''), ('Deck cost calculator', 'deck-cost-calculator-ottawa', 'deck cost calculator Ottawa', 'default')]
for t, s, k, m in C:
    v = 'pricing not in pricing.json yet' if any(x in s for x in ['stairs', 'privacy', 'skirting', 'lighting', 'resurfacing', 'commercial', 'expansion']) else ''
    add('C Pricing', t + ' in Ottawa', s, k, 'commercial-research', 'Pricing resource', 3, 2, 3, 3 if not v else 1, verify=v, calc=('preset ' + m) if m else 'default')
add('C Pricing', 'Deck cost in Ottawa (main guide)', 'post/deck-cost-ottawa', 'deck cost Ottawa', 'commercial-research', 'Pricing resource', 3, 2, 0, 3, overlap='/post/deck-cost-ottawa', action='improve existing',
    notes='Old Wix figures ($35-55, $45-75/sq ft) approved for update to pricing.json (Owner Q13); numbers only')
for b in [20, 30, 40, 50, 60, 75, 100, 150]:
    add('C Pricing', f'What a ${b},000 deck or outdoor project looks like in Ottawa', f'{b}k-deck-ottawa', f'${b},000 deck', 'commercial-research', 'Pricing resource', 3, 3 if b >= 40 else 2, 3, 2,
        notes='Size/material combos computed from pricing.json; illustrative, not real project budgets unless owner supplies')
add('C Pricing', 'Deck financing and payment planning', 'deck-financing-ottawa', 'deck financing Ottawa', 'commercial-research', 'Educational', 2, 1, 2, 1, verify='financing partners/policy')
# ---------- D. Premium and architectural ----------
D = ['Picture-frame deck borders', 'Two-tone and multi-colour decking', 'Curved deck and radius decking', 'Curved deck stairs', 'Built-in deck benches', 'Built-in deck planters',
     'Outdoor kitchen deck', 'Outdoor fireplace and fire table deck', 'Modern contemporary deck design', 'Minimalist deck design', 'Black railing modern deck', 'Resort-style backyard deck',
     'Outdoor dining deck', 'Entertainment deck', 'Multi-zone outdoor living', 'Premium fascia and trim details', 'Architectural deck design', 'Luxury poolside deck']
for t in D:
    s = re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '-ottawa'
    v = 'confirm curved PVC capability' if 'urved' in t else ('confirm gas/electrical partners' if 'kitchen' in t or 'fireplace' in t else '')
    add('D Premium', t + ' in Ottawa', s, t.lower() + ' Ottawa', 'commercial', 'Premium design', 3, 3, 3, 2 if not v else 1, verify=v)
# ---------- E. Rooftop ----------
E = ['Rooftop deck construction', 'Garage rooftop deck', 'Flat roof terrace', 'Townhouse rooftop deck', 'Rooftop deck cost', 'Rooftop deck materials', 'Rooftop privacy screens',
     'Rooftop glass railings', 'Rooftop deck drainage and waterproofing (homeowner guide)', 'Rooftop deck structural and permit considerations', 'Rooftop deck design ideas', 'Commercial rooftop terrace',
     'Rooftop deck replacement', 'Rooftop pergola']
for t in E:
    s = re.sub(r'[^a-z0-9]+', '-', t.lower().replace(' (homeowner guide)', '')).strip('-') + '-ottawa'
    edu = 'guide' in t or 'considerations' in t or 'ideas' in t or 'materials' in t
    add('E Rooftop', t + (' in Ottawa' if not edu else ''), s, t.lower().split(' (')[0], 'informational' if edu else 'commercial', 'Educational' if edu else 'Residential service',
        2 if edu else 3, 3, 3, 1, verify='' if edu else 'confirm rooftop work, engineering partner, insurance', notes='Education allowed now; service claims only after confirmation')
# ---------- F. Covered structures ----------
F = ['Covered deck', 'Deck roof addition', 'Pergola builder', 'Modern pergola', 'Aluminum pergola', 'Wood pergola', 'Louvered pergola', 'Privacy pergola', 'Gazebo deck', 'Screened porch on a deck',
     'Three-season room on a deck', 'Covered outdoor kitchen', 'Covered deck cost', 'Pergola cost', 'Preparing a deck for a future roof', 'Under-balcony patio and deck']
for t in F:
    s = re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '-ottawa'
    v = '' if t in ('Gazebo deck', 'Under-balcony patio and deck', 'Preparing a deck for a future roof') else 'confirm roof/pergola/enclosure services'
    add('F Covered and structures', t + ' in Ottawa', s, t.lower() + ' Ottawa', 'commercial', 'Residential service', 3, 3, 3, 2 if not v else 1, verify=v)
# ---------- G. Materials and manufacturers ----------
G = ['Pressure-treated decking', 'Cedar decking', 'Capped composite decking', 'Low-maintenance decking', 'Slip-resistant decking', 'Cool-touch and heat-resistant decking', 'Dark vs light decking colours', 'Decking for pools']
for t in G: add('G Materials', t + ' in Ottawa', re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '-ottawa', t.lower(), 'commercial-research', 'Material', 2, 2, 3, 3)
for brand in ['Trex', 'TimberTech', 'AZEK', 'Fiberon', 'Deckorators', 'MoistureShield', 'Envision', 'Clubhouse', 'Regal ideaRAIL', 'Fortress railing']:
    b = re.sub(r'[^a-z0-9]+', '-', brand.lower()).strip('-')
    add('G Materials', f'{brand} deck installation in Ottawa', f'{b}-deck-ottawa' if 'rail' not in b else f'{b}-ottawa', f'{brand} installer Ottawa', 'commercial', 'Material', 3, 3, 3, 1,
        verify=f'confirm we install {brand}; no certification claim unless documented')
    if brand in ('Trex', 'TimberTech', 'AZEK', 'Fiberon'):
        add('G Materials', f'{brand} colours and product lines guide', f'{b}-colours-guide', f'{brand} colours', 'informational', 'Material', 2, 2, 3, 2, verify='use current manufacturer data')
# ---------- H. Comparisons ----------
Hh = [('Composite vs PVC decking', ''), ('Composite vs cedar', ''), ('Cedar vs pressure-treated', ''), ('PVC vs wood decking', ''), ('Capped vs uncapped composite', ''), ('Solid vs hollow composite', ''),
      ('Trex vs TimberTech', 'use current manufacturer data'), ('TimberTech vs AZEK', 'use current manufacturer data'), ('Aluminum vs wood railing', ''), ('Glass vs cable railing', ''), ('Open vs closed stair risers', ''),
      ('Ground-level vs elevated deck', ''), ('Attached vs freestanding deck', ''), ('Covered vs uncovered deck', ''), ('Deck vs patio', ''), ('Composite deck vs interlock patio', ''),
      ('Deck resurfacing vs replacement', ''), ('Concrete footings vs helical piles', 'confirm footing types we use'), ('Privacy screen options compared', ''), ('Deck lighting options compared', '')]
for t, v in Hh:
    add('H Comparisons', t + ' for Ottawa homes', re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '-ottawa', t.lower(), 'commercial-research', 'Comparison', 2, 2, 3, 3 if not v else 1, verify=v)
add('H Comparisons', 'Composite vs wood decking', 'post/composite-vs-wood-decking-for-ottawa-homeowners-which-is-the-right-choice', 'composite vs wood', 'commercial-research', 'Comparison', 2, 2, 0, 3,
    overlap=OVERLAP['composite vs wood'], action='improve existing', notes='Old Wix figures ($15-25, $45/sq ft) approved for update to pricing.json (Owner Q13); numbers only')
add('H Comparisons', 'Glass vs aluminum railing', 'post/glass-vs-aluminum-railing-ottawa', 'glass vs aluminum railing', 'commercial-research', 'Comparison', 2, 2, 0, 3, overlap=OVERLAP['glass vs aluminum'], action='improve existing')
# ---------- I. Foundations and structure (education) ----------
I = ['Deck footings and frost depth in Ottawa', 'Helical piles for decks', 'Deck framing explained', 'Deck beams and joists', 'Ledger board attachment', 'Joist protection tape', 'Deck drainage', 'Deck load and hot tub weight',
     'Signs your deck structure is failing', 'Deck safety inspection checklist', 'Reusing existing deck framing', 'Building on uneven ground', 'How long does a deck last in Ottawa']
for t in I:
    v = 'confirm footing method' if 'elical' in t else ''
    add('I Structure', t, re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-').replace('-in-ottawa', '') + '-ottawa', t.lower(), 'informational', 'Educational', 1 if 'checklist' not in t else 2, 1, 3, 2, verify=v,
        notes='Education only; cite Ontario Building Code / City of Ottawa; no engineering instructions')
# ---------- J. Stairs, railings, privacy, finishing ----------
J = ['Custom deck stairs', 'Wide deck stairs', 'Deck stair landings', 'Black aluminum railing', 'Glass deck railing', 'Deck privacy screens',
     'Deck skirting', 'Under-deck storage and access doors', 'Deck fascia', 'Deck wind protection']
for t in J:
    s = re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '-ottawa'
    ov = '/railings' if 'railing' in t.lower() else ''
    add('J Stairs, railings, privacy', t + ' in Ottawa', s, t.lower() + ' Ottawa', 'commercial', 'Residential service', 3, 2, 2 if ov else 3, 3, overlap=ov,
        notes='Must go deeper than /railings and the city railing pages, or improve /railings instead' if ov else '')
# ---------- K. Lighting ----------
for t in ['Deck lighting', 'Stair riser lights', 'Deck post cap lights', 'Under-rail lighting', 'Recessed deck lights', 'Pergola lighting', 'Smart outdoor lighting', 'Outdoor electrical planning for decks']:
    add('K Lighting', t + ' in Ottawa', re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '-ottawa', t.lower(), 'commercial', 'Residential service', 2, 2, 3, 2,
        verify='confirm who does electrical (licensed partner) before service claims')
# ---------- L. Waterproofing / under-deck ----------
for t in ['Under-deck waterproofing', 'Dry space under a second-storey deck', 'Under-deck patio', 'Trex RainEscape drainage', 'Under-deck ceiling finishes', 'Under-deck lighting', 'Walkout patio under a deck']:
    add('L Under-deck', t + ' in Ottawa', re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '-ottawa', t.lower(), 'commercial', 'Residential service', 2, 3, 3, 1,
        verify='confirm under-deck systems we install')
# ---------- M. Replacement and renovation ----------
M_ = ['Deck replacement', 'Pressure-treated to composite conversion', 'Pressure-treated to PVC conversion', 'Composite deck resurfacing', 'Deck railing replacement', 'Deck stair replacement', 'Deck expansion',
      'Deck redesign and modernization', 'Second-storey deck renovation', 'Signs you need a new deck', 'Rotten deck repair', 'Deck safety assessment']
for t in M_:
    add('M Replacement', t + ' in Ottawa', re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '-ottawa', t.lower() + ' Ottawa', 'commercial', 'Residential service', 3, 2, 3, 3,
        notes='Use real before/after (second-storey rebuild, covered patio pair)')
add('M Replacement', 'Deck repair (city page exists only for Kanata)', 'deck-repair-ottawa', 'deck repair Ottawa', 'commercial', 'Residential service', 3, 1, 3, 3, overlap='/deck-repair-kanata',
    notes='Ottawa-wide page; Kanata page stays as local page')
# ---------- N. Pools, hot tubs, entertainment ----------
for t in ['Above-ground pool deck', 'In-ground pool deck', 'Composite pool deck', 'Pool deck replacement', 'Elevated hot tub deck', 'Sunken hot tub deck', 'Hot tub privacy', 'Barbecue deck', 'Outdoor lounge deck', 'Family gathering deck']:
    ov = OVERLAP['hot tub deck'] if 'hot tub' in t.lower() else ''
    add('N Pools and entertainment', t + ' in Ottawa', re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '-ottawa', t.lower(), 'commercial', 'Residential service', 3, 3, 2 if ov else 3, 2, overlap=ov,
        notes='Link from hot tub post; no load capacity claims' if ov else '')
# ---------- O. Locations (only new areas, unique local content required) ----------
covered = sorted({re.sub(r'^/(deck-builder|composite-deck|pvc-deck|aluminum-railing|glass-railing|deck-repair|backyard-makeover)-', '', u) for u in EXIST if re.match(r'^/(deck-builder|composite-deck)-', u)})
for area in ['Kanata Lakes', 'Richmond', 'North Gower', 'Navan', 'Kemptville', 'Almonte', 'Rockcliffe Park', 'The Glebe', 'Alta Vista', 'Beacon Hill', 'Blackburn Hamlet', 'Constance Bay', 'Ashton']:
    s = 'deck-builder-' + re.sub(r'[^a-z0-9]+', '-', area.lower().replace('the ', '')).strip('-')
    add('O Locations', f'Deck builder in {area}', s, f'deck builder {area}', 'commercial', 'Location', 3, 2, 3, 1, verify=f'confirm {area} is served; need real local project or local detail',
        notes='Must be meaningfully different from existing city pages (current city pages share 58-69% of their text)')
add('O Locations', 'Improve 89 existing city pages with unique local sections', 'service-areas', 'deck builder [area]', 'commercial', 'Location', 3, 2, 3, 2, action='improve existing',
    notes='Add new local sections (housing styles, lot types, real local projects); keep all Wix text; needs owner approval for each change')
# ---------- P. Permits and homeowner education ----------
P_ = ['When does a deck need a permit in Ottawa', 'Covered deck permits in Ottawa', 'Deck setbacks and property lines in Ottawa', 'Deck stair code requirements in Ontario', 'Preparing for your deck consultation',
      'How to read a deck estimate', 'Comparing deck contractor quotes', 'How to choose a deck contractor in Ottawa', 'Contractor insurance and WSIB explained', 'Deck workmanship warranties explained',
      'How long does deck construction take', 'Planning a spring deck in winter', 'Questions to ask a deck contractor', 'Deck maintenance by material', 'Does a deck add value to an Ottawa home']
for t in P_:
    ov = OVERLAP['deck permit'] if 'permit' in t.lower() and 'When' in t else (OVERLAP['deck estimate'] if 'estimate' in t else (OVERLAP['winter building'] if 'winter' in t else ''))
    s = re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-').replace('-in-ottawa', '').replace('-in-ontario', '') + ('-ottawa' if 'ontario' not in t.lower() else '-ontario')
    add('P Homeowner education', t, s, t.lower(), 'informational', 'Educational', 2 if any(x in t for x in ['choose', 'quotes', 'Questions', 'estimate', 'consultation']) else 1, 1, 2 if ov else 3, 3,
        overlap=ov, verify='cite City of Ottawa / OBC with date' if any(x in t.lower() for x in ['permit', 'code', 'setback']) else '', action='improve existing' if 'When does' in t else 'new page')
# ---------- Q. Commercial ----------
Q = ['Condominium deck replacement', 'Townhouse condo deck replacement program', 'Property manager deck services', 'Multi-unit deck construction', 'Phased deck replacement for condos', 'Commercial aluminum railing installation',
     'Restaurant patio deck', 'Commercial terrace construction', 'Condo deck budgeting guide for boards', 'Working in occupied buildings: what to expect', 'Commercial deck assessment checklist', 'Balcony renovation for condos']
for t in Q:
    edu = any(x in t for x in ['guide', 'expect', 'checklist'])
    add('Q Commercial', t + ('' if edu else ' in Ottawa'), re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '-ottawa', t.lower(), 'informational' if edu else 'commercial', 'Commercial', 3, 3, 3, 1,
        verify='' if edu else 'confirm commercial scope, project sizes, references', notes='Commercial inquiry form, no residential calculator')
# ---------- R. Wellness ----------
R = ['Outdoor sauna installation', 'Backyard sauna and cold plunge', 'Outdoor sauna cost', 'Sauna deck and platform', 'Sauna foundation planning', 'Winter outdoor sauna', 'Sauna privacy and screening',
     'Covered wellness retreat', 'Compact backyard wellness retreat', 'Luxury backyard spa', 'Scandinavian backyard retreat', 'Harvia sauna installation', 'Dundalk Leisurecraft sauna installation', 'Sauna and outdoor shower']
for t in R:
    v = 'confirm we install this brand' if any(b in t for b in ['Harvia', 'Dundalk']) else ('wellness prices from configurator only' if 'cost' in t else '')
    add('R Wellness', t + ' in Ottawa', re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '-ottawa', t.lower() + ' Ottawa', 'commercial', 'Wellness', 3, 3, 3, 2 if not v else 1, verify=v,
        notes='Link to /wellness/retreat-configurator; no health claims')
# ---------- S/T. Case studies and showcases ----------
for n in range(1, 6):
    add('S Case studies', f'Case study {n}: full project A to Z (owner supplies details)', f'projects/case-study-{n}', 'deck project Ottawa', 'commercial-research', 'Case study', 3, 3, 3, 1,
        verify='owner: photos, dimensions, budget range, permission to publish')
for t in ['Second-storey deck rebuild (before and after)', 'Covered patio composite deck (3D vs built)', 'Lit composite stairs showcase', 'Privacy screen showcase', 'Black railing showcase', 'Glass railing showcase',
          'Composite skirting and storage showcase', 'Backyard transformations gallery']:
    add('T Showcases', t, 'projects/' + re.sub(r'[^a-z0-9]+', '-', t.lower().split(' (')[0]).strip('-'), t.lower(), 'commercial-research', 'Project spotlight', 2, 3, 3, 3, notes='Real photos already on site')
# ---------- U. Design inspiration ----------
U = ['Modern deck ideas', 'Small backyard deck ideas', 'Large backyard deck ideas', 'Multi-level deck ideas', 'Elevated deck ideas', 'Covered deck ideas', 'Composite colour combinations', 'Dark deck designs',
     'Light deck designs', 'Privacy-focused deck designs', 'Family-friendly deck designs', 'Four-season backyard planning', 'Outdoor living master plan']
for t in U:
    add('U Inspiration', t + ' for Ottawa homes', re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '-ottawa', t.lower(), 'informational', 'Inspiration', 2, 2, 3, 2,
        notes='AI concept images allowed, labelled "Design inspiration"; real projects labelled as real')
# ---------- Hubs ----------
for t, s in [('Resources and planning guides', 'resources'), ('Deck pricing and budgeting hub', 'resources/deck-pricing'), ('Deck sizes and layouts hub', 'resources/deck-sizes'),
             ('Materials and manufacturers hub', 'resources/materials'), ('Premium and architectural decks hub', 'resources/premium-decks'), ('Covered and rooftop decks hub', 'resources/covered-rooftop'),
             ('Railings, stairs and lighting hub', 'resources/railings-stairs-lighting'), ('Replacement and renovation hub', 'resources/deck-replacement'), ('Foundations and construction hub', 'resources/construction'),
             ('Commercial resources hub', 'resources/commercial'), ('Outdoor wellness hub', 'resources/wellness'), ('Homeowner planning guides hub', 'resources/planning'), ('Completed projects hub', 'projects')]:
    add('Hubs', t, s, t.lower(), 'navigational', 'Hub', 2, 2, 3, 3, notes='Hub pages make every new page reachable; link from footer (needs approval) and /decks')

# priorities and phases
rows.sort(key=lambda r: (-r['score'], -r['_tie'][0], -r['_tie'][1]))  # ties: premium fit first (brief section 28)
for r in rows: r.pop('_tie')
# IDs are stable: a topic keeps the OP number it had in the last opportunities.csv (owner and Blogs chat refer to them);
# new topics get the next free numbers.
try:
    _prev = {x['proposed_url']: x['id'] for x in csv.DictReader(open(os.path.join(ROOT, 'seo', 'registry', 'opportunities.csv'), encoding='utf-8'))}
except Exception:
    _prev = {}
_next = max([int(v[3:]) for v in _prev.values()] or [0]) + 1
for i, r in enumerate(rows, 1):
    if r['proposed_url'] in _prev: r['id'] = _prev[r['proposed_url']]
    else: r['id'] = f'OP-{_next:03d}'; _next += 1
    r['priority'] = 'P1' if r['score'] >= 23 and not r['verify_before_build'] else ('P2' if r['score'] >= 19 else ('P3' if r['score'] >= 15 else 'P4'))
    r['phase'] = '1 (days 1-30)' if r['priority'] == 'P1' else ('2 (days 31-90)' if r['priority'] == 'P2' else ('3 (months 4-6)' if r['priority'] == 'P3' else '4 (months 7-12)'))
    if r['verify_before_build']: r['status'] = 'proposed: needs verification'
    if r['action'] == 'rejected': r['status'], r['priority'], r['phase'] = 'rejected', '-', '-'
    elif r['action'] != 'new page': r['status'] = 'improve existing'
# pages already in development (seo/registry/pages.json) carry their lifecycle status here
try:
    _built = {x['url']: x['status'] for x in json.load(open(os.path.join(ROOT, 'seo', 'registry', 'pages.json')))}
except Exception:
    _built = {}
for r in rows:
    if r['proposed_url'] in _built: r['status'] = _built[r['proposed_url']]
# owner decisions on overlaps with the Blogs chat (seo/registry/decisions.json), keyed by URL
try:
    _dec = json.load(open(os.path.join(ROOT, 'seo', 'registry', 'decisions.json')))['by_url']
except Exception:
    _dec = {}
for r in rows:
    d = _dec.get(r['proposed_url'])
    if not d: continue
    if d['status'] in ('rejected', 'consolidate'):
        r['status'], r['priority'], r['phase'] = (d['status'] if d['status'] == 'rejected' else 'consolidate into ' + d['into']), '-', '-'
    r['notes'] = (r['notes'] + ' | ' if r['notes'] else '') + ('Service page only: ' if d['status'] == 'service-only' else '') + d['why']
urls = [r['proposed_url'] for r in rows]; dup = {u for u in urls if urls.count(u) > 1}
assert not dup, dup
out = os.path.join(ROOT, 'seo', 'registry', 'opportunities.csv')
with open(out, 'w', newline='', encoding='utf-8') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
# readable top 100 (new pages only, buildable now)
top = [r for r in rows if r['action'] == 'new page' and not r['verify_before_build']][:100]
with open(os.path.join(ROOT, 'seo', 'TOP-100.md'), 'w', encoding='utf-8') as fh:
    fh.write('# Top 100 proposed opportunities\n\nGenerated from `seo/registry/opportunities.csv` by `seo/scripts/opportunities.py` (owner answers of Nov 29 2026 applied). Regenerate after changes. None of these exist yet unless `registry/pages.json` says so.\n\n')
    fh.write('| # | Priority | Score | Cluster | Proposed page | URL | Template | Calculator | Notes |\n|---|---|---|---|---|---|---|---|---|\n')
    for i, r in enumerate(top, 1):
        fh.write(f"| {i} | {r['priority']} | {r['score']} | {r['cluster']} | {r['title']} | `{r['proposed_url']}` | {r['template']} | {r['calculator'] or '-'} | {r['notes'][:90]} |\n")
import collections
print('rows', len(rows), '| new pages', sum(r['action'] == 'new page' for r in rows), '| improve existing', sum(r['action'] != 'new page' for r in rows), '| need verification', sum(bool(r['verify_before_build']) for r in rows))
print(collections.Counter(r['priority'] for r in rows))
print(collections.Counter(r['cluster'] for r in rows))
