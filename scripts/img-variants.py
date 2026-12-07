"""Phone-sized copies of large photos: public/img/<name>-800w.webp for every .webp 1200 px wide or more.
src/ui.tsx Img adds them as srcset, so phones download about a quarter of the bytes. Run after adding photos:
    python3 scripts/img-variants.py
Also makes the small header logo and favicon. Needs Pillow (not part of the Docker build; commit the output)."""
import glob, os
from PIL import Image
made = 0
for f in sorted(glob.glob('public/img/*.webp')):
    if f.endswith('-800w.webp'):
        continue
    out = f[:-5] + '-800w.webp'
    im = Image.open(f)
    if im.size[0] < 1200 or os.path.exists(out):
        continue
    h = round(im.size[1] * 800 / im.size[0])
    im.convert('RGB').resize((800, h), Image.LANCZOS).save(out, 'WEBP', quality=78, method=6)
    made += 1
logo = Image.open('public/img/ottawa-deck-pro-logo.png').convert('RGBA')
logo.resize((96, 96), Image.LANCZOS).save('public/img/ottawa-deck-pro-logo-96.webp', 'WEBP', quality=90, method=6)
logo.resize((64, 64), Image.LANCZOS).save('public/img/ottawa-deck-pro-icon-64.png', optimize=True)
print('variants made:', made)
