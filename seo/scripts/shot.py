"""Screenshot local preview pages (desktop + mobile) for visual QA. Usage: python3 shot.py page1,page2"""
import asyncio, sys
from playwright.async_api import async_playwright

PAGES = sys.argv[1].split(',')
import os
BASE = 'file://' + os.path.abspath('preview')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for w, tag in [(1366, 'd'), (390, 'm')]:
            pg = await b.new_page(viewport={'width': w, 'height': 900})
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            for name in PAGES:
                await pg.goto(f'{BASE}/{name}/index.html', wait_until='networkidle')
                await pg.add_style_tag(content='.reveal{opacity:1!important;transform:none!important}')
                h = await pg.evaluate('document.body.scrollHeight')
                for y in range(0, h, 700):
                    await pg.evaluate(f'window.scrollTo(0,{y})'); await pg.wait_for_timeout(60)
                await pg.evaluate('window.scrollTo(0,0)'); await pg.wait_for_timeout(500)
                await pg.screenshot(path=f'/tmp/shots/{name}-{tag}.png', full_page=True)
                sw = await pg.evaluate('document.documentElement.scrollWidth')
                tot = await pg.evaluate("(document.querySelector('[data-calc-total]')||{}).textContent")
                print(name, tag, 'scrollWidth', sw, 'calc', tot, 'errors', errs)
                errs.clear()
        await b.close()

asyncio.run(main())
