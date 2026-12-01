"""Package preview pages as self-contained folders for private artifact previews.
Usage: python3 pack_preview.py <preview_dir> <out_dir> <links.json> slug1 slug2 ...
links.json maps a site path (e.g. /elevated-deck-ottawa) to a preview URL; every other internal link points to the live site."""
import json, os, re, shutil, sys

preview, out, links_file = sys.argv[1], sys.argv[2], sys.argv[3]
slugs = sys.argv[4:]
links = json.load(open(links_file)) if os.path.exists(links_file) else {}
LIVE = 'https://www.ottawadeckpro.ca'

for slug in slugs:
    src = os.path.join(preview, slug, 'index.html')
    html = open(src, encoding='utf-8').read()
    dst = os.path.join(out, slug)
    shutil.rmtree(dst, ignore_errors=True)
    os.makedirs(os.path.join(dst, 'img'), exist_ok=True)
    os.makedirs(os.path.join(dst, 'assets'), exist_ok=True)
    # page links: ../x/index.html or ../index.html (depth 1 pages)
    def page_link(m):
        target, hash_ = m.group(1), m.group(2) or ''
        path = '/' if target == 'index.html' else '/' + target[:-len('/index.html')]
        if path == '/' + slug:
            return 'href="' + (hash_ or '#') + '"'
        if path in links:
            return 'href="' + links[path] + hash_ + '"'
        return 'href="' + LIVE + ('' if path == '/' else path) + hash_ + '"'
    html = re.sub(r'href="\.\./((?:[a-z0-9\-/]+/)?index\.html)(#[^"]*)?"', page_link, html)
    # assets and images: ../assets/... ../img/... ../media/...
    used = set(re.findall(r'\.\./img/([^"\'\s)?,]+)', html))
    media = set(re.findall(r'\.\./media/([^"\'\s)?,]+)', html))
    html = re.sub(r'\.\./(assets|img|media)/', r'\1/', html)
    for f in used:
        p = os.path.join(preview, 'img', f)
        if os.path.exists(p):
            shutil.copy(p, os.path.join(dst, 'img', f))
    for f in media:
        p = os.path.join(preview, 'media', f)
        if os.path.exists(p) and os.path.getsize(p) < 12_000_000:
            os.makedirs(os.path.join(dst, 'media'), exist_ok=True)
            shutil.copy(p, os.path.join(dst, 'media', f))
    for f in ('site.css', 'site.js'):
        shutil.copy(os.path.join(preview, 'assets', f), os.path.join(dst, 'assets', f))
    open(os.path.join(dst, 'index.html'), 'w', encoding='utf-8').write(html)
    files = [os.path.join(r, f) for r, _, fs in os.walk(dst) for f in fs]
    print(slug, len(files), 'files', round(sum(os.path.getsize(f) for f in files) / 1e6, 1), 'MB', 'left ../ refs:', len(re.findall(r'\.\./', html)))
