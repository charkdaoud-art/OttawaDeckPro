#!/usr/bin/env python3
"""Property Insights: City of Ottawa building permit ingestion.

Reads every City of Ottawa "issued building permits" workbook in a folder (any year, .xls or .xlsx),
finds the real permit records, maps each year's column names, keeps residential records, classifies each
permit into one or more project categories, removes duplicates and writes:

  server/data/property-insights.json.gz      customer-safe lookup database (server side only, never served)
  data/property-insights/processed/residential_permits.csv   internal cleaned database (local, gitignored)
  data/property-insights/processed/review_ambiguous.csv      records a person should check (local, gitignored)
  data/property-insights/manifest.json        source files, checksums, rows used (committed)
  data/property-insights/REPORT.md            data processing summary (committed)

Add a new year: drop the City's workbook in data/property-insights/raw/ and run
    python3 -I tools/property-insights/ingest.py
Nothing else changes. Original files are never modified.

What is never kept in any output: contractor, applicant or owner names, permit numbers (customer database),
plan and lot numbers, declared construction values, square footage, raw permit descriptions (customer database).
"""
import argparse, collections, datetime as dt, gzip, hashlib, json, os, re, sys
import pandas as pd

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SCHEMA = 1

# ---------- 1. columns: every spelling seen 2011 to 2023, lower-cased ----------
COLMAP = {
    'st #': 'st_no', 'street number': 'st_no', 'road': 'road', 'street name': 'road', 'pc': 'pc', 'postal code': 'pc',
    'ward': 'ward', 'plan': 'plan', 'plan number': 'plan', 'lot': 'lot', 'lot number': 'lot', 'contractor': 'contractor',
    'blg type': 'blg_type', 'building type': 'blg_type', 'municipality': 'muni', 'description': 'desc', 'd.u.': 'du',
    'value': 'value', 'ft2': 'ft2', 'sq ft': 'ft2', 'sq. ft.': 'ft2', 'permit#': 'permit', 'permit number': 'permit',
    'appl. type': 'app_type', 'application type': 'app_type', 'issued date': 'issued', 'permit issued date': 'issued',
    # City layout from September 2024 (combined address, metric area) and the owner's combined extract
    'street address': 'st_addr', 'st#': 'st_no', 'street no': 'st_no', 'postal': 'pc', 'bldg type': 'blg_type', 'community': 'muni',
    'dwelling units': 'du', 'd.u': 'du', 'du': 'du', 'floor area (sq ft)': 'ft2', 'ft²': 'ft2', 'sq.ft.': 'ft2', 'floor area (sq m)': 'ft2m',
    'square metres': 'ft2m', 'square meters': 'ft2m', 'sq m': 'ft2m', 'sq. m.': 'ft2m', 'permit #': 'permit', 'appl type': 'app_type',
    'source file': 'inner_file', 'source sheet': 'inner_sheet',
}
REQUIRED = {'desc', 'issued', 'blg_type'}  # plus either st_no + road (to Aug 2024) or st_addr (from Sep 2024)

# ---------- 2. residential building types ----------
RES_TYPES = {'single': 'Detached home', 'semi - detached': 'Semi-detached home', 'semi-detached': 'Semi-detached home', 'detached': 'Detached home',
             'rowhouse': 'Townhouse', 'stacked rowhouse': 'Stacked townhouse', 'duplex': 'Duplex', 'coach house': 'Coach house',
             'detached garage/shed': 'Detached home', 'residential': 'Home'}
RES_WORDS = re.compile(r'dwelling|house|home|semi|townhouse|rowhouse|duplex|triplex|cottage|garage|shed|deck|porch|pool|gazebo|accessory|sunroom|carport|cabana|pergola', re.I)
NONRES_WORDS = re.compile(r'apartment building|office|retail|restaurant|industrial|warehouse|school|church|hospital|commercial|institutional|\bstorey (?:mixed|office|retail)|tenant fit|\bunits? \d{3,}|condominium building|hotel|parking garage|plaza', re.I)

# ---------- 3. categories (one permit can match several) ----------
# id: (group, label, regex)
CATS = [
    ('deck', 'outdoor', 'Deck', r'\bdecks?\b|\bdecking\b|deck/|\bdeck\('),
    ('balcony', 'outdoor', 'Balcony', r'\bbalcon(?:y|ies)\b'),
    ('porch', 'outdoor', 'Porch or veranda', r'\bporch(?:es)?\b|\bverand(?:a|ah)s?\b|\bstoop\b'),
    ('sunroom', 'outdoor', 'Sunroom', r'sun ?room|solarium|\b[34][ -]?season\b|three[ -]season|four[ -]season'),
    ('pergola', 'outdoor', 'Pergola', r'pergola'),
    ('gazebo', 'outdoor', 'Gazebo or pavilion', r'gazebo|pavill?ion'),
    ('cabana', 'outdoor', 'Cabana', r'cabana'),
    ('outdoor_kitchen', 'outdoor', 'Outdoor kitchen', r'outdoor kitchen|outdoor fireplace'),
    ('covered_structure', 'outdoor', 'Covered outdoor structure', r'\bcanopy\b|\bawning\b|\bcarport\b|covered (?:deck|porch|patio)|\broof (?:over|above)'),
    ('pool', 'pool', 'Swimming pool', r'\bpool\b(?! house)|swimming|in-?ground|above[ -]ground'),
    ('hot_tub', 'pool', 'Hot tub', r'hot ?tub|\bspa\b|whirlpool'),
    ('pool_house', 'pool', 'Pool house', r'pool ?house|pool cabana|pool shed'),
    ('accessory', 'outdoor', 'Accessory building', r'\bshed\b|accessory (?:building|structure)|storage building|bunkie|workshop|studio'),
    ('garage', 'home', 'Garage', r'\bgarage\b'),
    ('new_home', 'home', 'New home', r'$^'),  # matched by is_new_home() below
    ('fireplace', 'home', 'Fireplace or wood stove', r'wood ?stove|fireplace|wood burning|pellet stove|chimney liner'),
    ('addition', 'home', 'Home addition', r'\baddition\b(?! of)|\bextend the (?:dwelling|house)'),
    ('secondary_unit', 'home', 'Secondary dwelling unit', r'secondary dwelling|additional dwelling unit|coach house|garden suite|\bsdu\b'),
    ('basement', 'home', 'Basement renovation', r'basement'),
    ('interior', 'home', 'Interior renovation', r'interior|renovat|finish the|kitchen|bathroom|ensuite'),
    ('exterior', 'home', 'Exterior renovation', r'exterior|window|door|siding|cladding|facade|roof\b|dormer|chimney|stairs?\b|steps\b|ramp'),
    ('structural', 'home', 'Structural work', r'underpin|foundation|structural|load[ -]bearing|\bbeams?\b|joist|lintel|retaining wall'),
    ('greenhouse', 'outdoor', 'Greenhouse', r'greenhouse'),
    ('home', 'home', 'Home', r'$^'),  # dwelling-level work with no more specific category (e.g. demolition of a house)
    ('fire_repair', 'home', 'Repair after damage', r'due to (?:a )?fire|fire damage|flood damage|damaged by|repair .*damage'),
]
CAT_RE = [(c, g, l, re.compile(r, re.I)) for c, g, l, r in CATS]
CAT_LABEL = {c: l for c, _, l, _ in CATS}
CAT_GROUP = {c: g for c, g, _, _ in CATS}
OUTDOOR_DECKISH = {'deck', 'balcony', 'porch', 'sunroom', 'pergola', 'gazebo', 'cabana', 'outdoor_kitchen', 'covered_structure'}
FALSE_DECK = re.compile(r'parking (?:deck|garage)|parkade|bridge deck|roof deck(?:ing)? (?:replacement|repair)|deck of the (?:bridge|parking)|steel deck|metal deck|concrete deck', re.I)
SKIP_ONLY = re.compile(r'^\s*(?:plumbing(?: permit)? only|plumbing permit only)|^\s*temporary permit|\btemporary tent\b|\bsign(?:age)? permit\b|^\s*(?:cancel)', re.I)
PLUMBING = re.compile(r'plumbing (?:permit )?only|backwater|backflow|protective plumbing|sewer', re.I)
REVISION = re.compile(r'^\s*revision to (?:permit|bp)|^\s*revised? permit|^\s*amend', re.I)
YARD = re.compile(r'\b(rear|front|side) yard\b|\bat the (rear|front|side)\b', re.I)
ROOFTOP = re.compile(r'roof ?top|roof deck|on the roof', re.I)
COVERED = re.compile(r'covered|roof over|with a roof|screened', re.I)
ELEVATED = re.compile(r'second[ -]storey|2nd[ -]storey|2nd floor|upper level|elevated|raised', re.I)
MULTI = re.compile(r'multi[ -]level|two[ -]level|2[ -]level|tiered', re.I)


def action_for(desc: str, cat: str) -> str:
    """new | replacement | alteration | extension | repair | removed | demolition"""
    d = desc.lower()
    if re.match(r'\s*demoli', d):
        return 'demolition'
    if cat == 'deck':
        rm = re.search(r'(?:remove|demolish)\w*\s+(?:an? |the |existing |2 storey |\d+ )*(?:existing )?(?:\w+ )?decks?\b', d)
        rp = re.search(r'(?:remove and replace|replac\w+|rebuil\w+|reconstruct\w*)[^.;]{0,40}\bdecks?\b|\bdecks?\b\s*(?:and (?:stairs|steps) )?(?:replacement|to be replaced|rebuild)', d)
        if rm and re.search(r'replac\w* (?:it |them )?with (?:a |an )?(?!(?:new )?(?:\w+ )?decks?\b)', d):
            return 'removed'
        build = re.search(r'(?:construct|build|install)\w*[^.;]{0,40}\bdecks?\b', d)
        ext = re.search(r'(?:addition|extension|extend)\w*\s+(?:to|of)\s+(?:an? |the |existing )*\w*\s*deck|enlarge\w* (?:the |an? )?(?:existing )?deck', d)
        if rp:
            return 'replacement'
        if ext:
            return 'extension'
        if rm and build:
            return 'replacement'
        if rm:
            return 'removed'
        if re.search(r'repair\w*[^.;]{0,30}\bdecks?\b', d):
            return 'repair'
        if re.search(r'alter\w*[^.;]{0,40}\bdecks?\b|\bdecks?\b[^.;]{0,30}alter', d):
            return 'alteration'
        return 'new'
    if re.search(r'remove and replace|replace|rebuild|reconstruct', d):
        return 'replacement'
    if re.search(r'repair', d):
        return 'repair'
    if cat in ('addition',) or re.search(r'construct|install|build|erect|enclos|finish', d):
        if re.search(r'alteration', d) and not re.search(r'construct|install|build|erect', d):
            return 'alteration'
        return 'new'
    if re.search(r'alter|convert|renovat|upgrade|modif', d):
        return 'alteration'
    return 'new'


ACTION_WORD = {'new': 'construction', 'replacement': 'replacement', 'alteration': 'alteration', 'extension': 'extension',
               'repair': 'repair', 'removed': 'removal', 'demolition': 'demolition'}


HOME_TYPES = r'(?:single[ -]family|singles?|semis?|townhomes?|detached|semi[ -]?detached|rowhouses?|townhouses?|town homes?|stacked|back[ -]to[ -]back|duplex|triplex|bungalow|cottage|dwellings?|homes?|houses?)'
NEW_HOME = re.compile(r'^\s*(?:construct|consturct|contruct|cosntruct|constuct|build|erect)\w*\s+(?!(?:an? )?(?:addition|deck|porch|garage|shed|secondary|sunroom|gazebo|accessory|pool|carport|second|interior|exterior)\b)((?:(?!\b(?:to|in|on|at|for|onto|beside|behind|within|into)\b|\bof (?:a|an|the|existing)\b)[^.;])){0,60}?\b' + HOME_TYPES + r'\b', re.I)
DWELLING = re.compile(r'\b' + HOME_TYPES + r'\b', re.I)


def classify(desc: str, app_type: str, blg: str):
    """Return (categories, primary, action, summary, confidence, flags)."""
    d = desc or ''
    cats = []
    for c, g, l, r in CAT_RE:
        if r.search(d):
            cats.append(c)
    flags = []
    if NEW_HOME.search(d) and not re.search(r'secondary dwelling|additional dwelling|garden suite|coach house', d[:80], re.I):
        cats.insert(0, 'new_home')
    if 'deck' in cats and FALSE_DECK.search(d):
        cats.remove('deck'); flags.append('non-residential deck wording')
    if 'pool' in cats and re.search(r'pool table|car ?pool|whirlpool', d, re.I) and not re.search(r'\bpool\b(?! table)', d.replace('whirlpool', ''), re.I):
        cats.remove('pool')
    if (app_type or '').lower().startswith('pool') and not ({'pool', 'hot_tub', 'pool_house'} & set(cats)):
        cats.append('pool')
    if 'addition' in cats and 'deck' in cats and re.search(r'addition (?:to|of) (?:an? |the |existing )*(?:\w+ )?deck', d, re.I) and not re.search(r'storey addition|addition to (?:an? |the )?(?:\d )?(?:storey )?(?:detached|semi|dwelling|house|home)', d, re.I):
        cats.remove('addition')
    if 'secondary_unit' in cats and 'basement' in cats:
        cats.remove('basement')  # the unit is the project; keep the summary simple
    if 'new_home' in cats:
        for c in ('interior', 'exterior'):
            if c in cats: cats.remove(c)
    if 'addition' in cats and re.search(r'additional dwelling', d, re.I) and not re.search(r'\baddition\b(?!al)', d, re.I):
        cats.remove('addition')
    if 'sunroom' in cats and re.search(r'seasonal (?:outdoor|garden)', d, re.I):
        cats.remove('sunroom')
    if (blg or '').lower() == 'detached garage/shed' and not ({'garage', 'accessory', 'pool_house', 'gazebo', 'cabana'} & set(cats)):
        cats.append('accessory')
    # exterior is a catch-all: drop it when a more specific outdoor or home category explains the work
    if 'deck' in cats and 'covered_structure' in cats and not re.search(r'canopy|awning|carport', d, re.I):
        cats.remove('covered_structure')
    if 'exterior' in cats and len(cats) > 1 and not re.search(r'exterior', d, re.I):
        cats.remove('exterior')
    if not cats and DWELLING.search(d):
        cats = ['home']
    if not cats:
        cats = ['other']
    demol = bool(re.match(r'\s*demoli', d, re.I))
    # primary category: outdoor living first (the reason this tool exists), then pools, then the home
    order = ['deck', 'sunroom', 'porch', 'balcony', 'pergola', 'gazebo', 'cabana', 'outdoor_kitchen', 'covered_structure', 'pool', 'pool_house', 'hot_tub',
             'new_home', 'addition', 'secondary_unit', 'garage', 'accessory', 'greenhouse', 'basement', 'structural', 'exterior', 'interior', 'fireplace', 'fire_repair', 'home', 'other']
    primary = sorted(cats, key=lambda c: order.index(c) if c in order else 99)[0]
    action = 'demolition' if demol else action_for(d, primary)
    # confidence
    conf = 'high'
    n_specific = len([c for c in cats if c not in ('exterior', 'interior', 'other')])
    if primary == 'other':
        conf = 'low'
    elif n_specific >= 3 or (primary == 'deck' and len(re.findall(r'\bdecks?\b', d, re.I)) and len(d) > 140):
        conf = 'medium'
    if primary == 'deck' and re.search(r'balcony/deck|deck/balcony|pool deck|deck around', d, re.I):
        conf = 'medium'; flags.append('deck wording may describe a balcony or pool surround')
    if REVISION.search(d):
        conf = 'medium'; flags.append('revision to an earlier permit')
    details = {}
    if primary == 'deck':
        details = {
            'covered': bool(COVERED.search(d)), 'elevated': bool(ELEVATED.search(d)), 'multi_level': bool(MULTI.search(d)),
            'rooftop': bool(ROOFTOP.search(d)),
        }
    y = YARD.search(d)
    yard = (y.group(1) or y.group(2)).lower() if y else ''
    return cats, primary, action, yard, conf, flags, details


GROUND = re.compile(r'ground[ -]level|at grade|on grade|low[ -]level', re.I)
SECOND = re.compile(r'second[ -](?:storey|story|level|floor)|2nd[ -](?:storey|story|level|floor)|\b2[ -]storey deck|\btwo[ -]storey deck|upper[ -]level|elevated|raised', re.I)


def deck_details(desc, cats, primary, action, yard, ft2):
    """Extra facts about a deck permit, kept only when they clearly belong to the deck:
    - area: the permit's recorded square footage, ONLY on deck-only permits (no addition, porch or other work on the
      same permit) and only in a plausible range. Never the area of a larger project.
    - level, covered, yard: from explicit words in the description."""
    if primary != 'deck' or action in ('demolition', 'removed'):
        return {}
    out = {}
    if yard: out['yd'] = yard
    if MULTI.search(desc): out['lv'] = 'multi'
    elif SECOND.search(desc): out['lv'] = 'upper'
    elif GROUND.search(desc): out['lv'] = 'ground'
    if COVERED.search(desc): out['cov'] = 1
    if ROOFTOP.search(desc): out['lv'] = 'roof'
    try: a = float(str(ft2).replace(',', ''))
    except Exception: a = 0
    if set(cats) == {'deck'} and 40 <= a <= 1500 and not re.search(r'\b(?:decks|blocks?|units)\b|\d+ decks', desc, re.I):
        out['a'] = int(round(a))
    return out


def summary_for(primary, cats, action, yard, details, revision):
    """Homeowner-friendly text built from the categories, never from the raw description."""
    label = CAT_LABEL.get(primary, 'Residential improvement')
    if primary == 'deck':
        kind = 'Covered deck' if details.get('covered') else 'Rooftop deck' if details.get('rooftop') else 'Multi-level deck' if details.get('multi_level') else 'Elevated deck' if details.get('elevated') else 'Deck'
        label = kind
    if primary == 'pool' and action == 'new':
        text = 'Swimming pool enclosure permit'
    elif primary == 'hot_tub' and action == 'new':
        text = 'Hot tub enclosure permit'
    elif primary == 'new_home' and action != 'demolition':
        text = 'New home construction permit'
    elif primary in ('home', 'new_home') and action == 'demolition':
        text = 'Home demolition permit'
    elif action == 'demolition':
        text = f'{label} demolition permit'
    elif action == 'removed':
        text = f'{label} removal permit'
    else:
        text = f'{label} {ACTION_WORD.get(action, "construction")} permit'
    if yard and primary in OUTDOOR_DECKISH | {'pool', 'hot_tub', 'pool_house', 'accessory', 'garage', 'addition'}:
        text += f' ({yard} yard)'
    others = [CAT_LABEL[c].lower() for c in cats if c != primary and c in CAT_LABEL and c not in ('exterior', 'interior')]
    if 'interior' in cats and primary != 'interior':
        others.append('interior work')
    if others:
        text += ', with ' + ', '.join(dict.fromkeys(others))
    if revision:
        text = 'Revision: ' + text[0].lower() + text[1:]
    return text


# ---------- 4. addresses ----------
SUFFIX = {
    'STREET': 'ST', 'ST': 'ST', 'AVENUE': 'AVE', 'AVE': 'AVE', 'AV': 'AVE', 'AV.': 'AVE', 'DRIVE': 'DR', 'DR': 'DR', 'ROAD': 'RD', 'RD': 'RD',
    'CRESCENT': 'CRES', 'CRES': 'CRES', 'CR': 'CRES', 'CRESC': 'CRES', 'WAY': 'WAY', 'PRIVATE': 'PRIV', 'PRIV': 'PRIV', 'PVT': 'PRIV',
    'CIRCLE': 'CIR', 'CIR': 'CIR', 'CIRC': 'CIR', 'CIRCUIT': 'CIR', 'COURT': 'CRT', 'CRT': 'CRT', 'CT': 'CRT', 'PLACE': 'PL', 'PL': 'PL',
    'LANE': 'LANE', 'LN': 'LANE', 'LA': 'LANE', 'TERRACE': 'TERR', 'TERR': 'TERR', 'TER': 'TERR', 'RIDGE': 'RIDGE', 'RDG': 'RIDGE',
    'WALK': 'WALK', 'BOULEVARD': 'BLVD', 'BLVD': 'BLVD', 'BOUL': 'BLVD', 'HEIGHTS': 'HTS', 'HTS': 'HTS', 'HGTS': 'HTS', 'GROVE': 'GROVE',
    'GR': 'GROVE', 'GRV': 'GROVE', 'ROW': 'ROW', 'MEWS': 'MEWS', 'DRIVEWAY': 'DRWY', 'DRWY': 'DRWY', 'PROMENADE': 'PROM', 'PROM': 'PROM',
    'TRAIL': 'TRAIL', 'TRL': 'TRAIL', 'TR': 'TRAIL', 'GATE': 'GATE', 'GT': 'GATE', 'BAY': 'BAY', 'PARKWAY': 'PKY', 'PKY': 'PKY', 'PKWY': 'PKY',
    'GARDENS': 'GDNS', 'GARDEN': 'GDNS', 'GDN': 'GDNS', 'GDNS': 'GDNS', 'SQUARE': 'SQ', 'SQ': 'SQ', 'PARK': 'PK', 'PK': 'PK', 'LOOP': 'LOOP',
    'CANYON': 'CANYON', 'KEY': 'KEY', 'LINE': 'LINE', 'SIDEROAD': 'SDRD', 'SDRD': 'SDRD', 'HIGHWAY': 'HWY', 'HWY': 'HWY',
    'CONCESSION': 'CONC', 'CONC': 'CONC', 'COMMON': 'CMN', 'CMN': 'CMN', 'CLOSE': 'CLOSE', 'GREEN': 'GRN', 'GRN': 'GRN', 'GLEN': 'GLEN',
    'VIEW': 'VIEW', 'VISTA': 'VISTA', 'HOLLOW': 'HOLLOW', 'LANDING': 'LANDNG', 'LANDNG': 'LANDNG', 'POINT': 'PT', 'PT': 'PT', 'HILL': 'HILL',
    'HEATH': 'HEATH', 'CROSSING': 'CROSS', 'CROSS': 'CROSS', 'RUN': 'RUN', 'PATH': 'PATH', 'END': 'END', 'MANOR': 'MANOR', 'WOOD': 'WOOD',
}
DIRS = {'N': 'N', 'NORTH': 'N', 'S': 'S', 'SOUTH': 'S', 'E': 'E', 'EAST': 'E', 'W': 'W', 'WEST': 'W'}
# French street types come first ("RUE DE LA FONTAINE", "CHEMIN VANIER"): the type is kept as a normalized prefix and
# leading articles are dropped, so "Rue de la Fontaine", "rue Fontaine" and "RUE DE LA FONTAINE" match. Mirrored in server/property.mjs.
FR_PREFIX = {'RUE': 'RUE', 'CHEMIN': 'CH', 'CH': 'CH', 'AVENUE': 'AV', 'AV': 'AV', 'BOULEVARD': 'BOUL', 'BOUL': 'BOUL', 'BD': 'BOUL',
             'PROMENADE': 'PROM', 'PROM': 'PROM', 'PLACE': 'PL', 'CROISSANT': 'CROIS', 'CROIS': 'CROIS', 'COURS': 'COURS', 'COUR': 'COUR',
             'VOIE': 'VOIE', 'PRIVE': 'PRIVE', 'IMPASSE': 'IMP', 'IMP': 'IMP', 'MONTEE': 'MONTEE', 'ALLEE': 'ALLEE', 'RANG': 'RANG', 'ROUTE': 'RTE',
             'RTE': 'RTE', 'CARRE': 'CARRE', 'TERRASSE': 'TSSE', 'SENTIER': 'SENT', 'PASSAGE': 'PASS', 'COTE': 'COTE', 'QUAI': 'QUAI'}
FR_DIRS = {'EST': 'E', 'OUEST': 'O', 'NORD': 'N', 'SUD': 'S', 'E': 'E', 'O': 'O', 'N': 'N', 'S': 'S'}
ARTICLES = re.compile(r"^(?:DE LA |DE L'|DE L |DES |DU |DE |D'|D |LA |LE |LES |L'|L )")


def deaccent(t: str) -> str:
    import unicodedata
    return ''.join(c for c in unicodedata.normalize('NFKD', t) if not unicodedata.combining(c))


def norm_street(road: str):
    """'country lane west' -> ('COUNTRY LANE W', 'COUNTRY', 'LANE', 'W'); 'Rue de la Forteresse' -> ('RUE FORTERESSE', 'FORTERESSE', 'RUE', '')"""
    r = deaccent(str(road or '')).upper().replace('\u2019', "'")
    r = BILINGUAL_DIR.sub(lambda m: _BD[m.group(0).split('/')[1]], r)
    r = re.sub(r'[.,]', ' ', r)
    r = re.sub(r"[^A-Z0-9' /]", ' ', r.replace('-', ' '))
    r = re.sub(r'\s+', ' ', r).strip()
    if not r:
        return '', '', '', ''
    w = r.split(' ')
    # French style: type first, and the name does not end in an English street type
    if len(w) > 1 and w[0] in FR_PREFIX and w[-1] not in SUFFIX:
        prefix = FR_PREFIX[w[0]]
        rest = w[1:]
        direction = ''
        if len(rest) > 1 and rest[-1] in FR_DIRS:
            direction = FR_DIRS[rest.pop()]
        core = ' '.join(rest)
        while True:
            c2 = ARTICLES.sub('', core)
            if c2 == core or not c2:
                break
            core = c2
        core = core.replace("'", ' ').strip()
        core = re.sub(r'^SAINTE ', 'STE ', re.sub(r'^SAINT ', 'ST ', core))
        return ' '.join(x for x in (prefix, core, direction) if x), core, prefix, direction
    direction = ''
    if len(w) > 2 and w[-1] in DIRS:
        direction = DIRS[w.pop()]
    suffix = ''
    if len(w) > 1 and w[-1] in SUFFIX:
        suffix = SUFFIX[w.pop()]
    core = ' '.join(w).replace("'", ' ')
    core = re.sub(r'\s+', ' ', core).strip()
    core = re.sub(r'^SAINTE ', 'STE ', re.sub(r'^SAINT ', 'ST ', re.sub(r'^MOUNT ', 'MT ', core)))
    full = ' '.join(x for x in (core, suffix, direction) if x)
    return full, core, suffix, direction


BILINGUAL_DIR = re.compile(r'\b(?:EST/EAST|OUEST/WEST|NORD/NORTH|SUD/SOUTH|EAST/EST|WEST/OUEST|NORTH/NORD|SOUTH/SUD)\b')
_BD = {'EST': 'E', 'EAST': 'E', 'OUEST': 'W', 'WEST': 'W', 'NORD': 'N', 'NORTH': 'N', 'SUD': 'S', 'SOUTH': 'S'}


def split_street_address(line: str):
    """One line of the City's combined 'Street Address' field (Sep 2024 on) -> (st_no in the older City style, road).
    'Unit/Lot 52 - Block 3 - 903 GOSLING POND CRES' -> ('903', 'GOSLING POND CRES')   (Unit/Lot and Block are builder lot ids, not civic units)
    '958 B WOODROFFE AVE #3' -> ('958 B -3', 'WOODROFFE AVE');  '17 / CEDAR RD' -> ('17', 'CEDAR RD')"""
    t = str(line or '').strip()
    if not t: return None
    seg = [x.strip() for x in t.split(' - ')]
    t = next((x for x in reversed(seg) if re.match(r'^\d', x)), seg[-1])
    unit = ''
    m = re.search(r'\s#\s*([A-Za-z0-9]+)\s*$', t)
    if m: unit, t = m.group(1), t[:m.start()]
    m = re.match(r'^(\d+)\s*(?:([A-Za-z])(?=\s+\S+\s))?\s*/?\s*(.+)$', t)
    if not m: return None
    no = m.group(1) + (' ' + m.group(2).upper() if m.group(2) else '') + (' -' + unit if unit else '')
    return no, m.group(3)


def explode_addresses(df):
    """Rows with the combined field become one row per listed address; metric floor area is converted for the deck-area rule."""
    if 'st_addr' not in df.columns:
        return df
    for c in ('st_no', 'road'):
        if c not in df.columns: df[c] = None
    rows = []
    for rec in df.to_dict('records'):
        sa = rec.get('st_addr')
        if (not isinstance(rec.get('st_no'), str) or not rec.get('st_no').strip()) and isinstance(sa, str) and sa.strip():
            for line in [x for x in sa.split('\n') if x.strip()]:
                p = split_street_address(line)
                if p: rows.append({**rec, 'st_no': p[0], 'road': p[1]})
        else:
            rows.append(rec)
    out = pd.DataFrame(rows)
    if 'ft2m' in out.columns:
        m = pd.to_numeric(out['ft2m'], errors='coerce') * 10.7639
        out['ft2'] = pd.to_numeric(out.get('ft2'), errors='coerce').fillna(m)
    return out


def norm_number(st_no: str):
    """'39  -5' -> ('39', '5'); '307 B' -> ('307B', ''); '999 A -9' -> ('999A', '9'). Returns ('', '') if unusable."""
    s = str(st_no or '').upper().strip()
    if not s or s == 'NAN' or not re.match(r'^\d', s):
        return '', ''
    unit = ''
    if '-' in s:
        s, unit = s.split('-', 1)
        unit = re.sub(r'[^A-Z0-9]', '', unit)
    s = s.replace('/', ' ').strip()
    m = re.match(r'^(\d+)\s*([A-Z])?\b', s)
    if not m:
        return '', ''
    num = m.group(1).lstrip('0') or '0'
    return num + (m.group(2) or ''), unit


def norm_pc(pc: str):
    p = re.sub(r'[^A-Z0-9]', '', str(pc or '').upper())
    return f'{p[:3]} {p[3:]}' if re.match(r'^[A-Z]\d[A-Z]\d[A-Z]\d$', p) else ''


def addr_key(num, unit, street):
    return f'{num}|{unit}|{street}'


# ---------- 5. reading ----------
def read_city_workbook(path):
    """Yield DataFrames of permit rows from every worksheet that has a permit header row; skip summaries."""
    x = pd.ExcelFile(path)
    found = []
    for s in x.sheet_names:
        raw = pd.read_excel(x, sheet_name=s, header=None, dtype=str)
        hdr = None
        for i in range(min(20, len(raw))):
            vals = [str(v).strip().lower() for v in raw.iloc[i].tolist()]
            got = {COLMAP[v] for v in vals if v in COLMAP}
            if REQUIRED <= got and ({'st_no', 'road'} <= got or 'st_addr' in got):
                hdr = i; break
        if hdr is None:
            found.append((s, None, len(raw)))
            continue
        cols = [COLMAP.get(str(v).strip().lower(), f'_x{j}') for j, v in enumerate(raw.iloc[hdr].tolist())]
        df = raw.iloc[hdr + 1:].copy()
        df.columns = cols
        df['src_sheet'] = s
        df['src_row'] = range(hdr + 2, hdr + 2 + len(df))
        df = explode_addresses(df)
        found.append((s, df, len(df)))
    return found


def split_addr(col):
    """'574 A CHAPEL ST' -> ('574 A', 'CHAPEL ST'); '685 / COOPER ST' -> ('685', 'COOPER ST'); '39-5 MAIN ST' -> ('39 -5', 'MAIN ST')"""
    m = col.fillna('').str.upper().str.extract(r'^\s*(\d+)\s*(?:([A-Z])(?=\s+\S+\s))?\s*/?\s*(?:-\s*(\w+))?\s+(.+)$')
    num = m[0].fillna('') + m[1].fillna('').map(lambda x: (' ' + x) if x else '') + m[2].fillna('').map(lambda x: (' -' + x) if x else '')
    return num, m[3]


def read_odp_supplement(path):
    """The owner's direct-mail workbook: City permits Dec 2023 to Oct 2026, already filtered by type and value.
    Only its 'Permits (filtered)' sheet is used, mapped to the City columns. Everything else in it is ignored."""
    df = pd.read_excel(path, sheet_name='Permits (filtered)', dtype=str)
    out = pd.DataFrame({
        'st_no': split_addr(df['address'])[0], 'road': split_addr(df['address'])[1],
        'pc': df['postal_code'], 'blg_type': df['building_type'], 'muni': df['former_municipality'], 'desc': df['description'],
        'permit': df['permit_number'], 'app_type': '', 'issued': df['permit_date'],
    })
    out['src_sheet'] = 'Permits (filtered): ' + df['source_file_sheet'].fillna('')
    out['src_row'] = range(2, 2 + len(out))
    return out


def read_aging_supplement(path):
    """The owner's aging-decks workbook: deck permits 2011 to 2018 taken from City files, including 2014 and 2015,
    which are not among the City workbooks provided. Rows that repeat a City record are removed as duplicates."""
    df = pd.read_excel(path, sheet_name=0, dtype=str)
    out = pd.DataFrame({
        'st_no': split_addr(df['address'])[0], 'road': split_addr(df['address'])[1],
        'pc': df['postal_code'], 'blg_type': df['building_type'], 'muni': df['former_municipality'], 'desc': df['permit_description'],
        'permit': df['permit_number'], 'app_type': '', 'issued': df['permit_issued_date'],
    })
    out['src_sheet'] = 'All 2597 homes: ' + df['source_file'].fillna('')
    out['src_row'] = range(2, 2 + len(out))
    return out



# ---------- Quebec (Gatineau, Cantley): owner workbook of municipal permit lists, already residential ----------
QC_TYPE = {  # English work type in the workbook -> (category, also)
    'New home construction': ('new_home', []), 'Shed': ('accessory', []), 'Above-ground pool or hot tub': ('pool', []), 'Garage': ('garage', []),
    'Interior renovation': ('interior', []), 'Exterior siding renovation': ('exterior', []), 'Windows / doors renovation': ('exterior', []),
    'Renovation / repair': ('home', []), 'Pool or spa': ('pool', []), 'Spa / hot tub': ('hot_tub', []), 'Home addition': ('addition', []),
    'Basement finishing': ('basement', []), 'Roof renovation': ('exterior', []), 'Foundation / structural work': ('structural', []),
    'Sunroom / veranda addition': ('sunroom', []), 'Accessory dwelling / added unit': ('secondary_unit', []), 'In-ground pool': ('pool', []),
    'Fire-damage repair': ('fire_repair', []), 'Carport': ('covered_structure', []), 'Accessory building': ('accessory', []),
    'Stairs renovation': ('exterior', []), 'Pool modification': ('pool', []), 'Deck / terrace': ('deck', []),
    'Porch / balcony / deck': ('porch', ['balcony']), 'Deck / terrace / porch / balcony': ('deck', ['porch']),
}


def qc_action(fr: str, cat: str) -> str:
    f = deaccent(fr).lower()
    if re.search(r'demoli|enlevement', f): return 'removed' if cat in ('pool', 'deck') else 'demolition'
    if re.search(r'remplac', f): return 'replacement'
    if re.search(r'repar|restaur', f): return 'repair'
    if re.search(r'agrandissement', f): return 'new' if cat in ('addition', 'sunroom') else 'extension'
    if re.search(r'renov|modif', f): return 'alteration'
    return 'new'


def qc_numbers(raw: str):
    """'29..31' -> ['29','31']; '157-159-163' -> ['157','159','163']; '78a' -> ['78A']"""
    t = raw.upper().strip()
    m = re.match(r'^(\d+)\.\.(\d+)$', t)
    if m:
        a, b = int(m.group(1)), int(m.group(2))
        if 0 < b - a <= 12:
            step = 2 if (a % 2) == (b % 2) else 1
            return [str(x) for x in range(a, b + 1, step)]
        return [str(a)]
    if re.match(r'^\d+(?:-\d+)+$', t):
        return t.split('-')
    m = re.match(r'^(\d+)([A-Z])?$', t)
    return [m.group(1).lstrip('0') + (m.group(2) or '')] if m else []


def read_quebec(path):
    """Rows from the owner's Gatineau/Cantley workbook (.numbers, or a folder of CSV exports with the same sheet names)."""
    sheets = {}
    if path.lower().endswith('.numbers'):
        try:
            from numbers_parser import Document
        except ImportError:
            print('numbers-parser not installed: skipping', path, file=sys.stderr); return [], {}
        doc = Document(path)
        for sh in doc.sheets:
            rows = sh.tables[0].rows(values_only=True)
            sheets[sh.name] = pd.DataFrame(rows[1:], columns=rows[0]) if rows else pd.DataFrame()
    info = {k: len(v) for k, v in sheets.items()}
    out = []
    for name in ('Gatineau', 'Cantley'):  # 'Aylmer' is a subset of 'Gatineau' (same rows): not read again
        df = sheets.get(name)
        if df is None or df.empty: continue
        for i, d in enumerate(df.to_dict('records'), start=2):
            addr = str(d.get('Address') or '').strip()
            m = re.match(r'^([\dA-Za-z.\-]+)\s+(.+)$', addr)
            if not m: continue
            nums = qc_numbers(m.group(1))
            if not nums: continue
            wt = str(d.get('Work type (English)') or '')
            fr = str(d.get('Work type (French, as published)') or '')
            try: year = int(float(d.get('Year issued')))
            except Exception: year = None
            try: month = int(float(d.get('Month issued')))
            except Exception: month = None
            muni = str(d.get('Municipality') or name)
            sector = str(d.get('Sector') or '') if 'Sector' in df.columns else ''
            out.append({'nums': nums, 'road': m.group(2), 'municipality': muni + (f' ({sector})' if sector and sector != muni else ''), 'year': year, 'month': month,
                        'wt': wt, 'fr': fr, 'src_file': os.path.basename(path), 'src_sheet': name, 'src_row': i})
    return out, info


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--raw', default=os.path.join(ROOT, 'data/property-insights/raw'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'server/data/property-insights.json.gz'))
    ap.add_argument('--processed', default=os.path.join(ROOT, 'data/property-insights/processed'))
    ap.add_argument('--manifest', default=os.path.join(ROOT, 'data/property-insights/manifest.json'))
    ap.add_argument('--include-quebec', action='store_true', help='also ingest the Gatineau/Cantley workbook (off for the Ottawa-only launch)')
    args = ap.parse_args()
    os.makedirs(args.processed, exist_ok=True)
    files = sorted(f for f in os.listdir(args.raw) if re.search(r'\.(xlsx?|xlsm|numbers)$', f, re.I) and not f.startswith('~$'))
    manifest, frames, quebec = [], [], []
    qc_dup_sheet = 0
    for f in files:
        p = os.path.join(args.raw, f)
        sha = hashlib.sha256(open(p, 'rb').read()).hexdigest()
        if re.search(r'aging_decks', f, re.I):
            df = read_aging_supplement(p)
            df['src_file'] = f; df['src_kind'] = 'supplement'
            frames.append(df)
            manifest.append({'file': f, 'sha256': sha, 'role': 'supplement: deck permits 2011 to 2018, kept only for months no full City file covers (now none: superseded by the full 2014 and 2015 City files)', 'sheets': [{'sheet': 'All 2597 homes', 'rows': len(df)}]})
            continue
        if f.lower().endswith('.numbers') and not args.include_quebec:
            manifest.append({'file': f, 'sha256': sha, 'role': 'kept locally, not ingested: Ottawa-only launch (use --include-quebec to add Gatineau and Cantley later)', 'sheets': []})
            continue
        if f.lower().endswith('.numbers'):
            qrows, info = read_quebec(p)
            quebec.extend(qrows)
            manifest.append({'file': f, 'sha256': sha, 'role': 'Quebec: Gatineau (2006 to 2016 full years, selected months 2019 to 2022 and 2025) and Cantley (selected months of 2026), residential permits', 'sheets': [{'sheet': k, 'rows': v, 'used': k in ('Gatineau', 'Cantley'), 'reason': 'subset of the Gatineau sheet (duplicate rows)' if k == 'Aylmer' else ('summary' if k == 'Summary' else '')} for k, v in info.items()]})
            qc_dup_sheet = max(0, info.get('Aylmer', 1) - 1)
            continue
        if re.search(r'direct_mail', f, re.I):
            df = read_odp_supplement(p)
            df['src_file'] = f; df['src_kind'] = 'supplement'
            frames.append(df)
            manifest.append({'file': f, 'sha256': sha, 'role': 'supplement: pre-filtered City permits Dec 2023 to Oct 2026, kept only for months no full City file covers (now none: superseded by the full 2024 to 2026 City files)', 'sheets': [{'sheet': 'Permits (filtered)', 'rows': len(df)}]})
            continue
        sheets = read_city_workbook(p)
        m = {'file': f, 'sha256': sha, 'role': 'City of Ottawa issued permits', 'sheets': []}
        for s, df, n in sheets:
            m['sheets'].append({'sheet': s, 'rows': n, 'used': df is not None, 'reason': '' if df is not None else 'summary or empty sheet'})
            if df is not None:
                df['src_file'] = f; df['src_kind'] = 'city'
                frames.append(df)
        manifest.append(m)
    a = pd.concat(frames, ignore_index=True)
    stats = collections.OrderedDict()
    stats['raw_rows_read'] = int(len(a))
    a = a[a['desc'].notna() | a['st_no'].notna()].copy()
    a = a[~a['st_no'].fillna('').str.contains(r'total', case=False)]
    stats['raw_permit_records'] = int(len(a))
    a['issued_dt'] = pd.to_datetime(a['issued'], errors='coerce', format='mixed')
    excluded = collections.Counter()
    rows = []
    review = []
    for r in a.itertuples(index=False):
        desc = str(r.desc if isinstance(r.desc, str) else '').strip()
        blg = str(r.blg_type if isinstance(r.blg_type, str) else '').strip()
        app = str(r.app_type if isinstance(r.app_type, str) else '').strip()
        blg_l = blg.lower()
        # residential filter
        if blg_l in RES_TYPES:
            res = True
        elif blg_l == 'demolition':
            res = bool(RES_WORDS.search(desc)) and not NONRES_WORDS.search(desc)
        elif blg_l in ('other', 'farm', ''):
            res = (app.lower().startswith('pool') or bool(re.search(r'dwelling|\bdeck\b|porch|sunroom|\bpool\b', desc, re.I))) and not NONRES_WORDS.search(desc)
        else:
            res = False
        if not res:
            excluded['non-residential building type or description'] += 1; continue
        if not desc:
            excluded['no description'] += 1; continue
        if PLUMBING.search(desc) and not re.search(r'deck|porch|addition|construct a \d', desc, re.I):
            excluded['plumbing-only permit'] += 1; continue
        if SKIP_ONLY.search(desc):
            excluded['temporary, sign or cancelled permit'] += 1; continue
        num, unit = norm_number(r.st_no)
        street, core, suffix, direction = norm_street(r.road)
        if not num or not street:
            excluded['unusable address'] += 1; continue
        cats, primary, action, yard, conf, flags, details = classify(desc, app, blg)
        revision = bool(REVISION.search(desc))
        d = r.issued_dt
        date = d.strftime('%Y-%m-%d') if pd.notna(d) else ''
        if not date:
            flags.append('missing issue date')
            conf = 'low'
        permit = re.sub(r'\s', '', str(r.permit or '')) if isinstance(r.permit, str) else ''
        if permit in ('-', 'nan'):
            permit = ''
        btype = RES_TYPES.get(blg_l, 'Home' if blg_l in ('demolition', 'other', 'farm', '') else blg)
        if blg_l == 'detached garage/shed':
            btype = 'Detached home'
        rec = {
            'key': addr_key(num, unit, street), 'number': num, 'unit': unit, 'street': street, 'street_core': core, 'street_suffix': suffix,
            'street_dir': direction, 'postal_code': norm_pc(r.pc), 'municipality': str(r.muni).strip() if isinstance(r.muni, str) else '',
            'building_type': btype, 'issued': date, 'year': int(date[:4]) if date else None, 'categories': cats, 'primary': primary,
            'action': action, 'summary': summary_for(primary, cats, action, yard, details, revision), 'confidence': conf,
            'deck_covered': details.get('covered', False), 'deck_elevated': details.get('elevated', False), 'deck_multi_level': details.get('multi_level', False),
            'revision': revision, 'source_file': r.src_file, 'source_kind': r.src_kind, 'source_year': int(date[:4]) if date else None,
            'permit_id': permit, '_desc': desc, '_flags': flags, 'region': 'ON',
            'details': deck_details(desc, cats, primary, action, yard, getattr(r, 'ft2', None)),
        }
        rows.append(rec)
        if conf == 'low' or flags:
            review.append(rec)
    qc_skip = collections.Counter()
    for q in quebec:
        fr_l = deaccent(q['fr']).lower()
        if re.search(r"abattage d'arbres|captage eau|puits|enseig", fr_l):
            qc_skip['tree cutting, wells and signs (not a home improvement)'] += 1; continue
        cat, also = QC_TYPE.get(q['wt'], ('other', []))
        if cat == 'other':
            cat = 'structural' if 'soutenement' in fr_l else 'fireplace' if 'foyer' in fr_l else 'outdoor_kitchen' if 'cuisine ext' in fr_l else 'other'
        if q['wt'] == 'Deck / terrace / porch / balcony':
            conf = 'medium'
        else:
            conf = 'high' if cat != 'other' else 'low'
        action = qc_action(q['fr'], cat)
        street, core, suffix, direction = norm_street(q['road'])
        if not street:
            qc_skip['unusable address'] += 1; continue
        date = f"{q['year']}-{q['month']:02d}" if q['year'] and q['month'] else (str(q['year']) if q['year'] else '')
        cats = [cat] + [a for a in also if a != cat]
        summary = 'Deck, porch or balcony permit' if q['wt'] == 'Deck / terrace / porch / balcony' else 'Porch or balcony construction permit' if cat == 'porch' else summary_for(cat, cats, action, '', {}, False)
        for num in q['nums']:
            area = re.sub(r'[^A-Z ]', ' ', deaccent(q['municipality']).upper()).split()
            area_key = (area[-1] if len(area) > 1 else area[0]) if area else 'QC'
            rows.append({'key': addr_key(num, '', street) + '|' + area_key, 'number': num, 'unit': '', 'street': street, 'street_core': core, 'street_suffix': suffix, 'street_dir': direction,
                         'postal_code': '', 'municipality': q['municipality'], 'building_type': 'Home', 'issued': date, 'year': q['year'], 'categories': cats, 'primary': cat,
                         'action': action, 'summary': summary, 'confidence': conf, 'deck_covered': False, 'deck_elevated': False, 'deck_multi_level': False, 'revision': False,
                         'source_file': q['src_file'], 'source_kind': 'quebec', 'source_year': q['year'], 'permit_id': '', '_desc': q['fr'] + ' | ' + q['wt'], '_flags': [], 'region': 'QC', 'details': {}})
    stats['quebec_rows_read'] = len(quebec)
    stats['quebec_excluded'] = dict(qc_skip)
    stats['quebec_duplicate_sheet_rows_not_read'] = qc_dup_sheet
    stats['excluded'] = dict(excluded)
    stats['residential_rows_before_dedup'] = len(rows)

    # ---------- 6. duplicates ----------
    # Supplements (owner lists built from City files) only fill months the full City files do not cover. A month counts as
    # covered when the City files hold 100+ residential rows for it. Everything else in a supplement repeats City data.
    city_months = collections.Counter(x['issued'][:7] for x in rows if x['source_kind'] == 'city' and x['issued'])
    covered = {m for m, n in city_months.items() if n >= 100}
    city_keys_month = {(x['key'], x['issued'][:7]) for x in rows if x['source_kind'] == 'city' and x['issued']}
    sup_unmatched, superseded_sup, kept_rows = 0, 0, []
    for x in rows:
        if x['source_kind'] == 'supplement' and x['issued'][:7] in covered:
            superseded_sup += 1
            if (x['key'], x['issued'][:7]) not in city_keys_month: sup_unmatched += 1
            continue
        kept_rows.append(x)
    rows = kept_rows
    stats['supplement_rows_superseded_by_city_files'] = superseded_sup
    stats['supplement_rows_superseded_without_same_month_city_record'] = sup_unmatched
    dup = collections.Counter()
    seen = {}
    out = []
    # city rows first so a supplement row that repeats a City row is the one dropped
    rows.sort(key=lambda x: (x['source_kind'] == 'supplement', x['issued'] or '9999'))
    def keep(x, k, why):
        if k in seen:
            dup[why] += 1; return False
        seen[k] = True; return True
    for x in rows:
        k1 = ('exact', x['key'], x['permit_id'], x['issued'], x['_desc'].lower())
        if not keep(x, k1, 'identical row (same permit, address, date and description)'):
            continue
        if x['permit_id']:
            k2 = ('permit', x['key'], x['permit_id'])
            if not keep(x, k2, 'same permit number at the same address (repeated row or other sheet)'):
                continue
        k3 = ('event', x['key'], x['issued'], x['primary'], x['action'])
        if not keep(x, k3, 'same address, same day, same project (across files)'):
            continue
        out.append(x)
    # revisions: when the original permit is at the same address, the revision is not a separate event
    orig_ids = {(x['key'], x['permit_id']) for x in out if x['permit_id']}
    final = []
    for x in out:
        if x['revision']:
            m = re.search(r'#\s*(\d{6,8})|BP#?\s*(\d{6,8})', x['_desc'], re.I)
            ref = (m.group(1) or m.group(2)) if m else ''
            if ref and (x['key'], ref) in orig_ids:
                dup['revision of a permit already listed for the address'] += 1
                continue
        final.append(x)
    stats['duplicates_removed'] = dict(dup)
    stats['duplicates_removed_total'] = int(sum(dup.values()))
    stats['residential_permit_records'] = len(final)

    # ---------- 7. demolished structures ----------
    # a demolition or removal hides earlier events of the same kind at that address from "existing improvement" logic
    by_addr = collections.defaultdict(list)
    for x in final:
        by_addr[x['key']].append(x)
    for k, lst in by_addr.items():
        lst.sort(key=lambda x: x['issued'] or '0000')
        for i, x in enumerate(lst):
            x['superseded'] = False
        for i, x in enumerate(lst):
            if x['action'] in ('demolition', 'removed'):
                dwelling = x['primary'] in ('new_home', 'other') or re.search(r'dwelling|house|townhouse|semi', x['_desc'], re.I)
                for y in lst[:i]:
                    if dwelling or y['primary'] == x['primary']:
                        y['superseded'] = True

    # ---------- 8. outputs ----------
    years = sorted({x['year'] for x in final if x['year']})
    cat_counts = collections.Counter(c for x in final for c in x['categories'])
    prim_counts = collections.Counter(x['primary'] for x in final)
    act_counts = collections.Counter(x['action'] for x in final)
    conf_counts = collections.Counter(x['confidence'] for x in final)
    dates = sorted(x['issued'] for x in final if x['issued'])
    stats.update({
        'unique_properties': len(by_addr), 'years_available': years,
        'deck_related_permits': cat_counts['deck'], 'pool_related_permits': cat_counts['pool'] + cat_counts['hot_tub'] + cat_counts['pool_house'],
        'addition_related_permits': cat_counts['addition'], 'category_counts': dict(cat_counts.most_common()), 'primary_counts': dict(prim_counts.most_common()),
        'action_counts': dict(act_counts.most_common()), 'confidence_counts': dict(conf_counts), 'records_for_review': len(review),
        'earliest_permit': dates[0] if dates else None, 'latest_permit': dates[-1] if dates else None,
        'missing_issue_date': sum(1 for x in final if not x['issued']),
        'supplement_records_kept': sum(1 for x in final if x['source_kind'] == 'supplement'),
        'quebec_records_kept': sum(1 for x in final if x['source_kind'] == 'quebec'), 'quebec_properties': len({x['key'] for x in final if x['source_kind'] == 'quebec'}),
    })
    # coverage by year and source
    cov = collections.defaultdict(lambda: {'city': 0, 'supplement': 0, 'quebec': 0})
    for x in final:
        if x['year']:
            cov[x['year']][x['source_kind']] += 1
    stats['by_year'] = {str(k): v for k, v in sorted(cov.items())}

    # internal cleaned database (no names, no values, no plan/lot; permit id kept for verification only)
    cols = ['key', 'number', 'unit', 'street', 'postal_code', 'municipality', 'building_type', 'issued', 'year', 'categories', 'primary', 'action',
            'summary', 'confidence', 'superseded', 'revision', 'source_file', 'source_year', 'permit_id']
    pd.DataFrame([{c: (';'.join(x[c]) if c == 'categories' else x[c]) for c in cols} for x in final]).to_csv(os.path.join(args.processed, 'residential_permits.csv'), index=False)
    pd.DataFrame([{**{c: (';'.join(x[c]) if c == 'categories' else x[c]) for c in ['key', 'issued', 'primary', 'action', 'summary', 'confidence', 'source_file', 'permit_id']}, 'flags': '; '.join(x['_flags']), 'description': x['_desc']} for x in review]).to_csv(os.path.join(args.processed, 'review_ambiguous.csv'), index=False)

    # customer-safe lookup database: compact, no permit numbers, no raw descriptions
    props = {}
    alt = collections.defaultdict(list)   # number|core -> keys (suffix and direction tolerant matching)
    for k, lst in by_addr.items():
        lst.sort(key=lambda x: x['issued'] or '0000')
        head = lst[-1]
        ev = []
        for x in lst:
            ev.append([x['issued'], x['primary'], [c for c in x['categories'] if c != x['primary']], x['action'], x['summary'],
                       {'high': 2, 'medium': 1, 'low': 0}[x['confidence']], 1 if x['superseded'] else 0, x['source_year'] or 0,
                       1 if x['source_kind'] == 'supplement' else 0, x.get('details') or {}])
        pcs = sorted({x['postal_code'] for x in lst if x['postal_code']})
        props[k] = {'a': f"{head['number']}{(' unit ' + head['unit']) if head['unit'] else ''} {head['street']}", 'p': pcs, 'm': head['municipality'], 'r': head.get('region', 'ON'),
                    't': collections.Counter(x['building_type'] for x in lst).most_common(1)[0][0], 'e': ev}
        alt[f"{head['number']}|{head['street_core']}"].append(k)
    db = {
        'schema': SCHEMA, 'generated': dt.date.today().isoformat(),
        'event_fields': ['issued', 'primary', 'also', 'action', 'summary', 'confidence(2 high,1 medium,0 low)', 'superseded', 'source_year', 'partial_source', 'deck_details{a: recorded sq ft on deck-only permits, lv: ground|upper|multi|roof, cov, yd}'],
        'categories': {c: {'label': CAT_LABEL[c], 'group': CAT_GROUP[c]} for c in CAT_LABEL} | {'other': {'label': 'Residential improvement', 'group': 'home'}},
        'coverage': {
            'ON': {'note': 'Ottawa records cover building permits issued from July 2011 to October 2026. January to June 2011 is not published by the City.', 'source': 'City of Ottawa building permit records (Open Data)',
                   'years': sorted({y for y, v in cov.items() if v['city'] or v['supplement']}), 'partial': {'2011': 'July to December only (January to June not published by the City)', '2026': 'January to October (November and December not yet published)'}},
            'QC': {'note': 'Gatineau records cover residential permits issued from 2006 to 2016, plus selected months of 2019 to 2022 and 2025. Cantley records cover selected months of 2026.', 'source': 'Ville de Gatineau and Municipalité de Cantley published permit lists',
                   'years': sorted({y for y, v in cov.items() if v['quebec']})},
            'earliest': stats['earliest_permit'], 'latest': stats['latest_permit'],
        },
        'source': 'City of Ottawa building permit records (Open Data); Ville de Gatineau and Municipalité de Cantley permit lists',
        'props': props, 'alt': {k: v for k, v in alt.items()},
    }
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    raw = json.dumps(db, separators=(',', ':'), ensure_ascii=False).encode()
    with gzip.GzipFile(args.out, 'wb', mtime=0) as g:
        g.write(raw)
    stats['lookup_db_bytes_gz'] = os.path.getsize(args.out)
    stats['lookup_db_bytes_raw'] = len(raw)
    json.dump({'generated': dt.date.today().isoformat(), 'files': manifest, 'stats': stats}, open(args.manifest, 'w'), indent=1, default=str)
    print(json.dumps(stats, indent=1, default=str))


if __name__ == '__main__':
    main()
