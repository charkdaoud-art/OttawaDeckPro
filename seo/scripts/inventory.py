#!/usr/bin/env python3
"""SEO inventory: reads the built site (dist/) and writes seo/registry/existing-pages.json + .csv.
Run after `npx tsx src/build.tsx`. Facts only come from the built HTML; fields marked *_inferred are
our own classification (not search data). Search Console fields stay empty until GSC is connected."""
import re, json, csv, glob, os, html, collections, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIST = os.path.join(ROOT, 'dist')
FAMS = {'deck-builder': ('Location: deck builder', 'deck builder'), 'composite-deck': ('Location: composite deck', 'composite deck'),
        'pvc-deck': ('Location: PVC deck', 'PVC deck'), 'aluminum-railing': ('Location: aluminum railing', 'aluminum railing'),
        'glass-railing': ('Location: glass railing', 'glass railing'), 'deck-repair': ('Location: deck repair', 'deck repair'),
        'backyard-makeover': ('Location: backyard makeover', 'backyard makeover')}
CORE = {'/': ('Home', 'deck builder Ottawa'), '/decks': ('Service', 'deck construction Ottawa'), '/railings': ('Service', 'deck railings Ottawa'),
        '/staining': ('Service', 'deck staining Ottawa'), '/fences': ('Service', 'fence installation Ottawa'), '/backyard-makeover': ('Service', 'backyard makeover Ottawa'),
        '/commercial-deck-construction': ('Commercial', 'commercial deck construction Ottawa'), '/wellness': ('Wellness', 'outdoor sauna Ottawa'),
        '/wellness/retreat-configurator': ('Wellness tool', 'outdoor wellness retreat configurator'), '/gallery': ('Showcase', 'deck projects Ottawa'),
        '/reviews': ('Trust', 'Ottawa Deck Pro reviews'), '/faq': ('Resource', 'deck questions Ottawa'), '/contacts': ('Contact', 'Ottawa Deck Pro contact'),
        '/service-areas': ('Hub: locations', 'deck builder service areas Ottawa'), '/blog': ('Hub: blog', 'deck blog Ottawa')}
def g(h, r):
    m = re.search(r, h, re.S | re.I); return html.unescape(re.sub('<[^>]+>', '', m.group(1))).strip() if m else ''
pages = {}
for f in sorted(glob.glob(os.path.join(DIST, '**', 'index.html'), recursive=True)):
    rel = '/' + os.path.relpath(os.path.dirname(f), DIST).replace('\\', '/')
    path = '/' if rel == '/.' else rel
    if path.startswith('/admin'): continue
    h = open(f, encoding='utf-8').read()
    robots = g(h, r'<meta name="robots" content="([^"]*)"')
    main = h.split('<footer')[0]
    main = re.sub(r'<header.*?</header>', '', main, flags=re.S)
    links_all = set(re.findall(r'href="(/[^"#?]*)', h))
    links_ctx = set(re.findall(r'href="(/[^"#?]*)', main))
    pages[path] = dict(
        url=path, production_url='https://www.ottawadeckpro.ca' + ('' if path == '/' else path),
        title=g(h, r'<title>(.*?)</title>'), meta_description=g(h, r'<meta name="description" content="([^"]*)"'),
        h1=g(h, r'<h1[^>]*>(.*?)</h1>'), canonical=g(h, r'<link rel="canonical" href="([^"]*)"'), robots=robots or 'index,follow',
        indexable=('noindex' not in robots.lower()), words=len(re.sub(r'<[^>]+>', ' ', re.sub(r'<script.*?</script>|<style.*?</style>', '', main, flags=re.S)).split()),
        h2_count=len(re.findall(r'<h2', main)), structured_data=sorted(set(re.findall(r'"@type":"([A-Za-z]+)"', h))),
        has_calculator=('data-calc' in h), has_form=('data-form=' in h), has_faq=('<details' in main),
        _out_ctx=sorted(l.rstrip('/') or '/' for l in links_ctx), _out_all=sorted(l.rstrip('/') or '/' for l in links_all))
inc_ctx = collections.Counter(); inc_all = collections.Counter()
for p in pages.values():
    for l in p['_out_ctx']:
        if l != p['url']: inc_ctx[l] += 1
    for l in p['_out_all']:
        if l != p['url']: inc_all[l] += 1
sitemap = set(re.findall(r'<loc>https://www\.ottawadeckpro\.ca([^<]*)</loc>', open(os.path.join(DIST, 'sitemap.xml')).read()))
sitemap = {s.rstrip('/') or '/' for s in sitemap}
rows = []
for p in pages.values():
    u = p['url']; fam = next((k for k in FAMS if u.startswith('/' + k + '-')), None)
    if fam:
        area = u[len(fam) + 2:].replace('-', ' ').title(); cat, kw = FAMS[fam][0], f'{FAMS[fam][1]} {area}'; geo = area; cluster = 'O: locations'
    elif u.startswith('/post/'):
        cat, kw, geo, cluster = 'Blog article', p['h1'].lower()[:80], 'Ottawa', 'Blog'
    else:
        cat, kw = CORE.get(u, ('Other', p['h1'].lower()[:60])); geo, cluster = 'Ottawa', 'Core'
    rows.append(dict(page_id='EX-' + (u.strip('/').replace('/', '-') or 'home'), status='published', category=cat, cluster=cluster,
        url=u, production_url=p['production_url'], title=p['title'], meta_description=p['meta_description'], h1=p['h1'],
        canonical=p['canonical'], canonical_ok=(p['canonical'].rstrip('/') == p['production_url'].rstrip('/')), indexable=p['indexable'],
        in_sitemap=(u in sitemap), primary_keyword_inferred=kw, geo=geo, words=p['words'], h2_count=p['h2_count'],
        structured_data='|'.join(p['structured_data']), calculator=p['has_calculator'], inquiry_form=p['has_form'], faq=p['has_faq'],
        incoming_links_contextual=inc_ctx[u], incoming_links_total=inc_all[u], outgoing_links_contextual=len(p['_out_ctx']),
        gsc_impressions='', gsc_clicks='', gsc_avg_position='', last_audited=datetime.date.today().isoformat()))
os.makedirs(os.path.join(ROOT, 'seo', 'registry'), exist_ok=True)
json.dump(rows, open(os.path.join(ROOT, 'seo', 'registry', 'existing-pages.json'), 'w'), indent=1, ensure_ascii=False)
with open(os.path.join(ROOT, 'seo', 'registry', 'existing-pages.csv'), 'w', newline='', encoding='utf-8') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
c = collections.Counter(r['category'] for r in rows)
print('pages', len(rows), '| indexable', sum(r['indexable'] for r in rows), '| in sitemap', sum(r['in_sitemap'] for r in rows), '| sitemap urls', len(sitemap))
for k, v in c.most_common(): print(f'  {v:3d} {k}')
print('canonical problems', [r['url'] for r in rows if r['indexable'] and not r['canonical_ok']][:5])
print('indexable not in sitemap', [r['url'] for r in rows if r['indexable'] and not r['in_sitemap']])
print('zero contextual incoming', [r['url'] for r in rows if r['incoming_links_contextual'] == 0 and r['indexable']][:20])
dup_t = [t for t, n in collections.Counter(r['title'] for r in rows).items() if n > 1]; print('duplicate titles', dup_t[:5])
dup_d = [t for t, n in collections.Counter(r['meta_description'] for r in rows).items() if n > 1 and t]; print('duplicate metas', len(dup_d))
