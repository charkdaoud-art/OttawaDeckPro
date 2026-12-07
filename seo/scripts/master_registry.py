"""Shared content registry for the website chat and the ODP Blogs chat: seo/registry/master-registry.csv.
One row per indexable page, plus reserved searches that no new page or post may target.
Inputs (regenerate first): seo/registry/existing-pages.csv (seo/scripts/inventory.py after a production build),
seo/registry/pages.json (npx tsx seo/scripts/registry.ts), content/posts/*.md front matter.
Run: python3 seo/scripts/master_registry.py"""
import csv, json, os, re, glob
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
R = os.path.join(ROOT, 'seo', 'registry')
pages = list(csv.DictReader(open(os.path.join(R, 'existing-pages.csv'))))
seo = {p['url']: p for p in json.load(open(os.path.join(R, 'pages.json')))}
posts = {}
for f in glob.glob(os.path.join(ROOT, 'content', 'posts', '*.md')):
    fm = open(f).read().split('---')[1]
    m = dict(re.findall(r'^(\w+):\s*(.*)$', fm, re.M))
    posts['/post/' + m.get('slug', '').strip()] = m
AREAS = {'deck-builder': 'deck builder', 'composite-deck': 'composite deck', 'pvc-deck': 'PVC deck', 'aluminum-railing': 'aluminum railing', 'glass-railing': 'glass railing', 'deck-repair': 'deck repair', 'backyard-makeover': 'backyard makeover'}
CORE = {
    '/': ('home', 'deck builder Ottawa', 'Ottawa deck contractor; custom decks Ottawa', 'commercial'),
    '/decks': ('service', 'custom decks Ottawa', 'deck cost calculator; composite decks; PVC decks; cedar decks', 'commercial'),
    '/railings': ('service', 'deck railings Ottawa', 'aluminum railing; glass railing', 'commercial'),
    '/staining': ('service', 'deck staining Ottawa', 'deck refinishing; deck sealing', 'commercial'),
    '/fences': ('service', 'fence installation Ottawa', 'privacy fence Ottawa', 'commercial'),
    '/backyard-makeover': ('service', 'backyard makeover Ottawa', 'backyard renovation Ottawa', 'commercial'),
    '/commercial-deck-construction': ('service', 'commercial deck construction Ottawa', 'condo and multi-unit decks', 'commercial'),
    '/wellness': ('service', 'outdoor sauna and cold plunge Ottawa', 'backyard wellness retreat', 'commercial'),
    '/property-insights': ('tool', 'how old is my deck', 'Ottawa deck permit history; Ottawa building permit lookup; property improvement history; deck condition check; deck replacement planning', 'tool'),
    '/gallery': ('hub', 'deck projects Ottawa', 'deck photos', 'commercial'),
    '/reviews': ('hub', 'Ottawa Deck Pro reviews', '', 'navigational'),
    '/faq': ('hub', 'deck building questions', '', 'informational'),
    '/blog': ('hub', 'deck blog Ottawa', '', 'informational'),
    '/service-areas': ('hub', 'deck builder service areas Ottawa', '', 'commercial'),
    '/resources': ('hub', 'deck planning resources Ottawa', '', 'informational'),
    '/contacts': ('contact', 'contact Ottawa Deck Pro', '', 'navigational'),
    '/privacy-policy': ('legal', '', '', 'navigational'),
}
# owner decisions, Dec 6 2026 (Property Insights SEO audit)
OVERLAPS = {
    '/16x20-deck-cost-ottawa': 'Lookbook (ideas, layouts). Cost belongs to /post/16x20-deck-cost-ottawa.',
    '/post/16x20-deck-cost-ottawa': 'Owns "16x20 deck cost". The lookbook /16x20-deck-cost-ottawa links here.',
    '/composite-decks-ottawa': 'Commercial. "Composite deck cost per square foot" belongs to the post.',
    '/post/composite-deck-cost-per-square-foot-ottawa': 'Owns "composite deck cost per square foot".',
    '/luxury-deck-ottawa': 'Commercial. Ideas belong to /post/luxury-deck-ideas-ottawa; cross-link.',
    '/post/luxury-deck-ideas-ottawa': 'Ideas only; cross-link to /luxury-deck-ottawa.',
    '/property-insights': 'Owns "how old is my deck" and "Ottawa permit history". No post may target them.',
    '/post/deck-permit-ottawa': 'Owns "do I need a deck permit". Link to /property-insights for permit history.',
    '/post/how-long-does-a-composite-deck-last-ottawa': 'Owns composite lifespan. /property-insights links here.',
}
LINK_PI = {'/post/deck-permit-ottawa', '/post/how-long-does-a-composite-deck-last-ottawa', '/post/best-deck-material-ottawa-winters', '/post/deck-building-mistakes-ottawa'}
rows = []
for p in pages:
    u = p['url']
    typ, kw, sec, intent, owner = 'other', p.get('primary_keyword_inferred', ''), '', 'commercial', 'website'
    fam = next((k for k in AREAS if u.startswith('/' + k + '-')), None)
    if u in CORE:
        typ, kw, sec, intent = CORE[u]
    elif u.startswith('/post/'):
        typ, intent, owner = 'blog', 'informational', 'blogs'
        m = posts.get(u)
        if m and m.get('keyword'): kw = m['keyword'].strip()
    elif u in seo:
        s = seo[u]; typ = 'topic'; kw = s.get('primary_keyword') or kw; sec = '; '.join(s.get('secondary_keywords') or []); intent = s.get('intent') or 'commercial'
    elif fam:
        place = u[len(fam) + 2:].replace('-', ' ')
        typ, kw, intent = 'area', f'{AREAS[fam]} {place}', 'commercial'
    rows.append({
        'url': u, 'type': typ, 'owner_chat': owner, 'status': p.get('status', ''), 'title': p['title'], 'h1': p['h1'],
        'canonical': p['canonical'], 'indexable': p['indexable'], 'in_sitemap': p['in_sitemap'],
        'primary_keyword': kw, 'secondary_keywords': sec, 'intent': intent,
        'overlap_rule': OVERLAPS.get(u, ''), 'link_opportunity': 'Add one in-text link to /property-insights' if u in LINK_PI else '',
        'last_audited': p.get('last_audited', ''),
    })
for kw, url in [('how old is my deck', '/property-insights'), ('how to find out how old your deck is', '/property-insights'), ('Ottawa building permit history lookup', '/property-insights'), ('how to check Ottawa building permit history', '/property-insights')]:
    rows.append({'url': '', 'type': 'reserved', 'owner_chat': 'website', 'status': 'reserved', 'title': '', 'h1': '', 'canonical': '', 'indexable': '', 'in_sitemap': '',
                 'primary_keyword': kw, 'secondary_keywords': '', 'intent': 'tool', 'overlap_rule': f'Reserved for {url}. Do not write a post or page for this search; link to {url}.', 'link_opportunity': '', 'last_audited': ''})
# Blogs chat plan (seo/registry/blog.json): every calendar post, so neither chat plans the same search twice
_blog = json.load(open(os.path.join(R, 'blog.json'))) if os.path.exists(os.path.join(R, 'blog.json')) else {'calendar': []}
_live = {r['url'] for r in rows}
for c in _blog['calendar']:
    u = c.get('url') or '/post/' + c['slug']
    if u in _live: continue
    rows.append({'url': u, 'type': 'planned-blog', 'owner_chat': 'blogs', 'status': f"planned (day {c['day']})", 'title': c['title'], 'h1': '', 'canonical': '', 'indexable': '', 'in_sitemap': '',
                 'primary_keyword': c['primary_keyword'], 'secondary_keywords': '; '.join(c.get('secondary_keywords') or []), 'intent': c.get('intent') or 'informational',
                 'overlap_rule': 'Blog owns this search (seo/registry/blog.json).', 'link_opportunity': '', 'last_audited': ''})
# planned website pages with an owner decision (seo/registry/decisions.json), with their OP numbers
_dec = json.load(open(os.path.join(R, 'decisions.json')))['by_url'] if os.path.exists(os.path.join(R, 'decisions.json')) else {}
_opp = {o['proposed_url']: o for o in csv.DictReader(open(os.path.join(R, 'opportunities.csv')))}
for u, d in _dec.items():
    o = _opp.get(u)
    if not o or u in _live: continue
    rows.append({'url': u, 'type': 'planned-page', 'owner_chat': 'website', 'status': f"{o['id']}: {o['status']}", 'title': o['title'], 'h1': '', 'canonical': '', 'indexable': '', 'in_sitemap': '',
                 'primary_keyword': o['primary_keyword'], 'secondary_keywords': '', 'intent': o['intent'], 'overlap_rule': d['why'], 'link_opportunity': '', 'last_audited': ''})
order = {'home': 0, 'tool': 1, 'service': 2, 'topic': 3, 'area': 4, 'blog': 5, 'hub': 6, 'contact': 7, 'legal': 8, 'other': 9, 'planned-page': 10, 'planned-blog': 11, 'reserved': 12}
rows.sort(key=lambda r: (order.get(r['type'], 9), r['url'] or r['primary_keyword']))
with open(os.path.join(R, 'master-registry.csv'), 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
from collections import Counter
print('master-registry.csv:', len(rows), 'rows', dict(Counter(r['type'] for r in rows)))
kws = Counter(r['primary_keyword'].lower() for r in rows if r['primary_keyword'] and r['type'] not in ('reserved', 'planned-page'))
print('same primary keyword on two URLs:', [k for k, n in kws.items() if n > 1])
