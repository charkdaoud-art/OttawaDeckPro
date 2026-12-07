"""Checks planned and drafted SEO pages against the Blogs chat registry (seo/registry/blog.json).
Run before building any new page (nightly batch included):  python3 seo/scripts/check_blog_overlap.py [--all]
Compares primary keywords and URLs of opportunities still in play and of seo-content.ts pages with every blog post
(existing, calendar, excluded). Exits 1 when an overlap has no owner decision in seo/registry/decisions.json.
--all lists every overlap, decided ones too."""
import csv, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
R = os.path.join(ROOT, 'seo', 'registry')
blog = json.load(open(os.path.join(R, 'blog.json')))
decisions = json.load(open(os.path.join(R, 'decisions.json')))['by_url'] if os.path.exists(os.path.join(R, 'decisions.json')) else {}
STOP = set('a an and the of in for to on is it do does how what why when your you my i can with vs or ottawa ottawas canada ontario deck decks decking page guide homes homeowners home best'.split())
def toks(s):
    s = re.sub(r'([a-z])s\b', r'\1', str(s).lower())
    return {w for w in re.split(r'[^a-z0-9]+', s) if w and w not in STOP and len(w) > 2 and not w.isdigit()}
posts = []
for e in blog['existing']: posts.append(('existing', e['url'], e['primary_keyword'] or e['title']))
for c in blog['calendar']: posts.append((f"calendar day {c['day']}", c['url'] or '/post/' + c['slug'], c['primary_keyword']))
for x in blog['excluded']: posts.append(('excluded', '', x['topic']))
cands = []
for r in csv.DictReader(open(os.path.join(R, 'opportunities.csv'))):
    if r['status'].startswith(('rejected', 'consolidate', 'improve existing', 'published')): continue
    cands.append((r['id'], r['proposed_url'], r['primary_keyword'] + ' ' + r['title']))
src = open(os.path.join(ROOT, 'src', 'seo-content.ts')).read()
for m in re.finditer(r"path: '([^']+)', status: '(\w+)'.*?keyword: '([^']+)'", src, re.S):
    if m.group(2) != 'published': cands.append(('draft', m.group(1), m.group(3)))  # live pages are already built; only drafts are checked
hits, open_ = [], 0
for cid, url, kw in cands:
    a = toks(kw)
    for where, purl, pkw in posts:
        b = toks(pkw)
        if not a or not b: continue
        j = len(a & b) / len(a | b)
        if j >= 0.5 or (len(a & b) >= 2 and len(a & b) == min(len(a), len(b))):
            d = decisions.get(url)
            hits.append((cid, url, where, purl, pkw, d['status'] if d else 'UNDECIDED'))
            if not d: open_ += 1
for h in hits:
    if '--all' in sys.argv or h[5] == 'UNDECIDED': print(f'{h[0]:8} {h[1]:48} <> {h[2]:16} {h[3] or "-":52} "{h[4]}"  [{h[5]}]')
print(f'{len(hits)} overlaps, {open_} without an owner decision')
sys.exit(1 if open_ else 0)
