#!/usr/bin/env python3
"""Property Insights brand assets: social share preview (1200x630) and the report QR code. Needs pillow + qrcode.
Run: python3 tools/property-insights/make_assets.py"""
import os, qrcode
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
IMG = os.path.join(ROOT, 'public/img')
F = '/usr/share/fonts/opentype/inter/'
def font(w, size): return ImageFont.truetype(F + {'b': 'InterDisplay-ExtraBold.otf', 's': 'InterDisplay-SemiBold.otf', 'r': 'Inter-Regular.otf'}[w], size)
# social preview: real ODP project photo, logo, curiosity headline, URL. No addresses or personal data, ever.
W, H = 1200, 630
bg = Image.open(os.path.join(IMG, 'aerial-composite-deck-glass-railing-balcony-ottawa.webp')).convert('RGB')
r = max(W / bg.width, H / bg.height); bg = bg.resize((int(bg.width * r) + 1, int(bg.height * r) + 1)); bg = bg.crop(((bg.width - W) // 2, (bg.height - H) // 2, (bg.width - W) // 2 + W, (bg.height - H) // 2 + H))
shade = Image.new('L', (W, H)); sd = ImageDraw.Draw(shade)
for x in range(W): sd.line([(x, 0), (x, H)], fill=int(235 - 170 * (x / W) ** 1.4))
bg = Image.composite(Image.new('RGB', (W, H), (14, 19, 17)), bg, shade)
d = ImageDraw.Draw(bg)
logo = Image.open(os.path.join(IMG, 'ottawa-deck-pro-logo.png')).convert('RGBA'); logo.thumbnail((86, 86)); bg.paste(logo, (64, 56), logo)
d.text((166, 72), 'OTTAWA DECK PRO', font=font('b', 26), fill=(247, 245, 240))
d.text((166, 106), 'PROPERTY INSIGHTS', font=font('s', 18), fill=(157, 212, 95))
d.text((64, 214), 'How old is', font=font('b', 92), fill=(247, 245, 240))
d.text((64, 314), 'your deck?', font=font('b', 92), fill=(157, 212, 95))
d.text((66, 440), 'Discover your property’s recorded improvement', font=font('r', 30), fill=(230, 232, 228))
d.text((66, 480), 'history and what your backyard could become.', font=font('r', 30), fill=(230, 232, 228))
d.rounded_rectangle((64, 548, 492, 594), radius=23, fill=(124, 188, 66)); d.text((86, 557), 'ottawadeckpro.ca/property-insights', font=font('s', 22), fill=(18, 22, 20))
bg.save(os.path.join(IMG, 'property-insights-how-old-is-your-deck-ottawa.jpg'), quality=86, optimize=True, progressive=True)
# QR code for the PDF report: the public tool (no personal data), tagged so scans are measurable
q = qrcode.QRCode(border=1, box_size=10, error_correction=qrcode.constants.ERROR_CORRECT_M)
q.add_data('https://www.ottawadeckpro.ca/property-insights?utm_source=report&utm_medium=qr&utm_campaign=property_insights_2027'); q.make(fit=True)
q.make_image(fill_color=(18, 22, 20), back_color='white').convert('RGB').save(os.path.join(IMG, 'property-insights-qr-ottawa-deck-pro.png'), optimize=True)
print('assets written')
