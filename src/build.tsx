// Static build. `tsx src/build.tsx` → dist/ (production, clean URLs) ; `--preview` → preview/ (relative links, no tracking)
import IMGMAP_RAW from '../content/image-map.json'
const IMGMAP = IMGMAP_RAW as Record<string, string>
import { PHOTOS as _PH, RENDERS as _RE } from './site'
const ALTS: Record<string, string> = {}
Object.values({ ..._PH, ..._RE } as any).forEach((p: any) => { if (p && p.file && p.alt) ALTS[p.file] = p.alt })
const PLACES = ['ottawa', 'kanata', 'stittsville', 'barrhaven', 'nepean', 'orleans', 'carp', 'almonte', 'manotick', 'arnprior']
const humanize = (f: string) => {
  const w = f.replace(/\.(webp|png|jpe?g)$/, '').split('-').filter(Boolean)
  const place = w.length && PLACES.includes(w[w.length - 1]) ? w.pop()! : PLACES.includes(w[0]) ? w.shift()! : 'ottawa'
  const t = w.join(' ').replace(/\bpvc\b/g, 'PVC').replace(/(\d+)x(\d+)/, '$1x$2')
  return `${t.charAt(0).toUpperCase() + t.slice(1)} in ${place.charAt(0).toUpperCase() + place.slice(1)} by Ottawa Deck Pro`
}
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import fs from 'node:fs'
import crypto from 'node:crypto'
import path from 'node:path'
import { execSync } from 'node:child_process'
import metaJson from '../content/meta.json'
import { CTX, REDIRECTS, finalPath } from './lib'
import { QuotePage } from './quote'
import { PropertyInsightsPage, PI_PATH } from './property-insights'
import { PrivacyPage, PRIVACY_PATH, PRIVACY } from './privacy'
import { CareersPage, CAREERS_PATH } from './careers'
import { ORIGIN } from './site'
import { loadPosts, NewPost } from './blog'
import { SeoTopicPage, ResourcesHub, builtSeoPages, hubBuilt } from './seopages'
import { SEO_PAGES, HUB_PAGE } from './seo-content'
import { Document } from './ui'
import { ExistingPage, Home, Gallery, Faq, Contacts, BlogIndex, Post, ServiceAreas, Wellness, Commercial, WellnessProduct, PRODUCTS, NotFound, Reviews } from './pages'

const preview = process.argv.includes('--preview')
const OUT = path.resolve(preview ? 'preview' : 'dist')
CTX.preview = preview

const existing = Object.keys(metaJson as object)
const routes: [string, () => React.ReactElement][] = []
for (const p of existing) {
  if (REDIRECTS[p]) continue // permanent 301 (content/collections/redirects.json): no page is built at this URL
  if (p === '/') routes.push([p, () => <Home />])
  else if (p === '/gallery') routes.push([p, () => <Gallery />])
  else if (p === '/faq') routes.push([p, () => <Faq />])
  else if (p === '/contacts') routes.push([p, () => <Contacts />])
  else if (p === '/blog') routes.push([p, () => <BlogIndex />])
  else if (p.startsWith('/post/')) routes.push([p, () => <Post path={p} />])
  else routes.push([p, () => <ExistingPage path={p} />])
}
if (existing.includes('/commercial-deck-construction')) throw new Error('URL conflict: /commercial-deck-construction already exists')
if (existing.includes('/reviews')) throw new Error('URL conflict: /reviews already exists')
routes.push(['/reviews', () => <Reviews />], ['/service-areas', () => <ServiceAreas />], ['/wellness', () => <Wellness />], ['/commercial-deck-construction', () => <Commercial />])
// new blog posts (drafts only in preview builds)
for (const bp of loadPosts(preview)) { if (existing.includes(bp.path)) throw new Error('URL conflict: ' + bp.path); routes.push([bp.path, () => <NewPost post={bp} />]) }
// permanent SEO pages (seo/README.md): drafts only in preview builds, never in production or the sitemap
{
  const pub = SEO_PAGES.filter((p) => p.status === 'published')
  if (pub.length && HUB_PAGE.status !== 'published') throw new Error('Publish /resources with the first SEO page: every SEO page breadcrumb links to it')
  const taken = new Set(routes.map(([p]) => p))
  for (const sp of builtSeoPages(preview)) { if (taken.has(sp.path)) throw new Error('URL conflict: ' + sp.path); routes.push([sp.path, () => <SeoTopicPage p={sp} />]) }
  if (hubBuilt(preview)) { if (taken.has(HUB_PAGE.path)) throw new Error('URL conflict: ' + HUB_PAGE.path); routes.push([HUB_PAGE.path, () => <ResourcesHub />]) }
}
for (const p of PRODUCTS) routes.push(['/wellness/products/' + p.slug, () => <WellnessProduct p={p} />])
routes.push(['/quote', () => <QuotePage />]) // Google Ads landing page: noindex, not linked, not in the sitemap
// Property Insights tool. Preview builds get a demo with invented addresses (no server in the preview); production never does.
{
  if (routes.some(([p]) => p === PI_PATH)) throw new Error('URL conflict: ' + PI_PATH)
  const demo = preview ? JSON.parse(execSync('node tests/property-insights/demo.mjs', { encoding: 'utf8' }).trim()) : undefined
  routes.push([PI_PATH, () => <PropertyInsightsPage demo={demo} />])
  // privacy policy: preview only until the owner approves the text (content/collections/privacy.json approved:true)
  if (!preview && PRIVACY.approved && !/^\d{4}-\d{2}-\d{2}$/.test(PRIVACY.effective)) throw new Error('content/collections/privacy.json: set effective to the go-live date (YYYY-MM-DD) before a production build')
  if (routes.some(([p]) => p === CAREERS_PATH)) throw new Error('URL conflict: ' + CAREERS_PATH)
  routes.push([CAREERS_PATH, () => <CareersPage />])
  if (preview || PRIVACY.approved) { if (routes.some(([p]) => p === PRIVACY_PATH)) throw new Error('URL conflict: ' + PRIVACY_PATH); routes.push([PRIVACY_PATH, () => <PrivacyPage />]) }
}

// redirects: every target is a live page (one hop, no chains, no loops) and no live page is redirected away
{
  const live = new Set(routes.map(([p]) => p))
  for (const [from, to] of Object.entries(REDIRECTS)) {
    if (live.has(from)) throw new Error(`Redirect source is still a live page: ${from}`)
    if (REDIRECTS[to]) throw new Error(`Redirect chain: ${from} -> ${to} -> ${REDIRECTS[to]}`)
    if (!live.has(to)) throw new Error(`Redirect target is not a live page: ${from} -> ${to}`)
  }
}

// never publish placeholder prices: every calculator range must be confirmed by the owner
{
  const pr = JSON.parse(fs.readFileSync('content/collections/pricing.json', 'utf8'))
  const unconfirmed = ['materials', 'railings', 'stairs'].flatMap((k) => pr[k].filter((o: any) => !o.confirmed).map((o: any) => `${k}: ${o.label}`))
  if (!preview && unconfirmed.length && !process.env.ALLOW_UNCONFIRMED_PRICES) throw new Error('Unconfirmed calculator prices (content/collections/pricing.json): ' + unconfirmed.join(', '))
  // Property Insights lifespan and cost-of-ownership assumptions: owner confirms before production (same rule)
  const own = JSON.parse(fs.readFileSync('content/collections/ownership.json', 'utf8'))
  if (!preview && !own.confirmed && !process.env.ALLOW_UNCONFIRMED_PRICES) throw new Error('Unconfirmed Property Insights assumptions (content/collections/ownership.json): set confirmed:true after the owner checks them')
}
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })
let n = 0
for (const [p, render] of routes) {
  CTX.path = p
  CTX.depth = p === '/' ? 0 : p.split('/').filter(Boolean).length
  // any remaining Wix CDN reference (structured data, og:image) points at the rehosted copy
  let html = ('<!DOCTYPE html>' + renderToStaticMarkup(render())).replace(/https:\/\/static\.wixstatic\.com\/media\/[^"'\s)\\]+/g, (u) => { const b = u.replace(/%7E/gi, '~').split('/v1/')[0]; return IMGMAP[b] ? ORIGIN + '/img/' + IMGMAP[b] : u })
  html = html.replace(/href="(\/[^"]*)"/g, (m, u) => `href="${finalPath(u)}"`)
  const file = p === '/' ? path.join(OUT, 'index.html') : path.join(OUT, p.slice(1), 'index.html')
  // fill empty or generic alt text from the photo library, else from the keyword file name
  html = html.replace(/<img\b[^>]*>/g, (tag) => {
    if (/aria-hidden="true"/.test(tag)) return tag
    const src = /src="([^"]+)"/.exec(tag)?.[1] || ''; const f = src.split('/img/').pop() || ''
    const alt = /alt="([^"]*)"/.exec(tag)?.[1]
    const weak = alt === undefined || alt === '' || /^(Ottawa Deck Pro project photo|Image by .*|IMG_?\d+.*|.*\.(jpe?g|png|webp|JPG)|BEFORE|AFTER)$/i.test(alt)
    if (!weak || !/\.(webp|png|jpe?g)$/.test(f)) return tag
    const good = ALTS[f] || humanize(f)
    return alt === undefined ? tag.replace('<img', `<img alt="${good}"`) : tag.replace(/alt="[^"]*"/, `alt="${good}"`)
  })
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, html)
  n++
}
// Rentals page shell (handoff doc v1.1): the same head, header, footer, styles and tracking as every page, with placeholders the
// Node server (server/rentals.mjs) fills from CRM data on each visit. Written outside dist/ so Caddy never serves it.
if (!preview) {
  CTX.path = '/rentals'; CTX.depth = 1
  const shellHtml = ('<!DOCTYPE html>' + renderToStaticMarkup(<Document meta={{ title: '@@R_TITLE@@', desc: '@@R_DESC@@', canonical: '@@R_CANON@@', robots: '@@R_ROBOTS@@', og: '@@R_OG@@', ld: ['@@R_LD@@'] }}><div dangerouslySetInnerHTML={{ __html: '@@R_MAIN@@' }} /></Document>)).replace(/href="(\/[^"]*)"/g, (m, u) => `href="${finalPath(u)}"`)
  for (const k of ['@@R_TITLE@@', '@@R_CANON@@', '@@R_ROBOTS@@', '@@R_OG@@', '@@R_LD@@', '@@R_MAIN@@']) if (!shellHtml.includes(k)) throw new Error('rentals shell placeholder missing: ' + k)
  fs.writeFileSync(path.join(OUT, '_rentals-shell.html'), shellHtml)
}
// assets
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true })
execSync(`npx tailwindcss -c tailwind.config.cjs -i styles/input.css -o ${OUT}/assets/site.css --minify`, { stdio: 'pipe' })
fs.copyFileSync('assets/site.js', path.join(OUT, 'assets/site.js'))
fs.copyFileSync('assets/property-insights.js', path.join(OUT, 'assets/property-insights.js'))
fs.copyFileSync('assets/property-insights-plan.js', path.join(OUT, 'assets/property-insights-plan.js'))
fs.copyFileSync('assets/pi-places.js', path.join(OUT, 'assets/pi-places.js'))
fs.copyFileSync('assets/rentals.js', path.join(OUT, 'assets/rentals.js'))
// cache-bust: every build gives site.css / site.js a new ?v= so browsers never mix old styles with new pages
{
  const v = crypto.createHash('md5').update(fs.readFileSync(path.join(OUT, 'assets/site.css'))).update(fs.readFileSync(path.join(OUT, 'assets/site.js')))
.update(fs.readFileSync(path.join(OUT, 'assets/property-insights.js'))).update(fs.readFileSync(path.join(OUT, 'assets/property-insights-plan.js'))).update(fs.readFileSync(path.join(OUT, 'assets/pi-places.js'))).update(fs.readFileSync(path.join(OUT, 'assets/rentals.js'))).digest('hex').slice(0, 10)
  const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (f.endsWith('.html')) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/(assets\/(?:site\.(?:css|js)|property-insights(?:-plan)?\.js|pi-places\.js))(?=["'])/g, `$1?v=${v}`)) } }
  walk(OUT)
}
if (fs.existsSync(path.join(OUT, '_rentals-shell.html'))) fs.renameSync(path.join(OUT, '_rentals-shell.html'), 'rentals-shell.html') // after cache-busting, so its asset links carry ?v=
fs.cpSync('public/img', path.join(OUT, 'img'), { recursive: true })
if (fs.existsSync('public/media')) fs.cpSync('public/media', path.join(OUT, 'media'), { recursive: true })
if (!preview && fs.existsSync('public/admin')) fs.cpSync('public/admin', path.join(OUT, 'admin'), { recursive: true })
if (!preview) { CTX.path = '/404'; CTX.depth = 0; fs.writeFileSync(path.join(OUT, '404.html'), '<!DOCTYPE html>' + renderToStaticMarkup(<NotFound />)) }
// 3D retreat configurator (single-file build, source project lives separately)
const cfg = path.resolve('public/wellness/retreat-configurator.html')
// noindex, follow (owner brief Dec 1 2026): a tool page with almost no text; kept out of the sitemap. Source file unchanged.
if (fs.existsSync(cfg)) {
  fs.mkdirSync(path.join(OUT, 'wellness/retreat-configurator'), { recursive: true })
  const c = fs.readFileSync(cfg, 'utf8')
  if (!/<head[^>]*>/i.test(c)) throw new Error('retreat-configurator.html has no <head>')
  fs.writeFileSync(path.join(OUT, 'wellness/retreat-configurator/index.html'), c.replace(/<meta name="robots"[^>]*>/gi, '').replace(/<head[^>]*>/i, (h) => h + '<meta name="robots" content="noindex, follow">'))
}

if (!preview) {
  const urls = routes.map(([p]) => p).filter((p) => p !== '/quote') // /quote is a noindex ads landing page
  // lastmod: content/sitemap-lastmod.json keeps a hash of each page's text; the date moves only when the page really changes.
  // A local production build updates the ledger (commit it with the change); the server build reads it as committed.
  const LEDGER = 'content/sitemap-lastmod.json'
  const ledger: Record<string, { h: string; d: string }> = fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')) : {}
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' })
  const lastmod: Record<string, string> = {}
  const next: typeof ledger = {}
  for (const u of urls) {
    const f = path.join(OUT, u === '/' ? 'index.html' : u.slice(1) + '/index.html')
    const main = /<main[^>]*>([\s\S]*)<\/main>/.exec(fs.readFileSync(f, 'utf8'))?.[1] || ''
    const text = main.replace(/<script[\s\S]*?<\/script>/g, '').replace(/\?v=[0-9a-f]+/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    const h = crypto.createHash('sha1').update(text).digest('hex').slice(0, 16)
    next[u] = ledger[u] && ledger[u].h === h ? ledger[u] : { h, d: today }
    lastmod[u] = next[u].d
  }
  if (!process.env.RAILWAY_ENVIRONMENT && !process.env.CI) fs.writeFileSync(LEDGER, JSON.stringify(next, null, 1) + '\n')
  // sitemap with image entries (keyword-rich file names + alt text as captions help Google Images)
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  const imgsFor = (u: string) => {
    const f = path.join(OUT, u === '/' ? 'index.html' : u.slice(1) + '/index.html')
    if (!fs.existsSync(f)) return ''
    const html = fs.readFileSync(f, 'utf8'); const seen = new Set<string>(); let out = ''
    for (const m of html.matchAll(/<img[^>]*?src="\/img\/([^"]+)"[^>]*?alt="([^"]*)"/g)) {
      if (seen.has(m[1]) || /logo|bbb/.test(m[1])) continue; seen.add(m[1])
      out += `<image:image><image:loc>${ORIGIN}/img/${m[1]}</image:loc>${m[2] ? `<image:caption>${m[2]}</image:caption>` : ''}</image:image>`
    }
    return out
  }
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map((u) => `  <url><loc>${ORIGIN}${u === '/' ? '' : u}</loc><lastmod>${lastmod[u]}</lastmod>${imgsFor(u)}</url>`).join('\n')}\n</urlset>\n`)
  fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nUser-agent: PetalBot\nDisallow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\nSitemap: ${ORIGIN}/rentals/sitemap.xml\n`)
  // Vercel config: clean URLs, no trailing slash (matches Wix), and the one proposed redirect
  fs.writeFileSync(path.join(OUT, 'vercel.json'), JSON.stringify({ cleanUrls: true, trailingSlash: false, redirects: Object.entries(REDIRECTS).map(([source, destination]) => ({ source, destination, permanent: true })) }, null, 2))
}
// Caddy redirect rules (imported by the Caddyfile; the Dockerfile copies this file next to it). Both /old and /old/ go to the final URL in one hop.
{
  const lines = Object.entries(REDIRECTS).flatMap(([from, to]) => [`\t${from} ${to}`, `\t${from}/ ${to}`])
  fs.writeFileSync('redirects.caddy', `# generated by src/build.tsx from content/collections/redirects.json: do not edit\nmap {path} {odp_moved} {\n${lines.join('\n')}\n\tdefault ""\n}\n@odp_moved_q {\n\tnot vars {odp_moved} ""\n\texpression {query} != ""\n}\nredir @odp_moved_q {odp_moved}?{query} 301\n@odp_moved not vars {odp_moved} ""\nredir @odp_moved {odp_moved} 301\n`)
}
console.log(`${preview ? 'preview' : 'production'}: ${n} pages → ${OUT}`)
