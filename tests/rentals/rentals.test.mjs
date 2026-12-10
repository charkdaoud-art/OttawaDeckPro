// Rentals storefront tests (handoff doc v1.1). Run: node tests/rentals/rentals.test.mjs  (needs a production build for rentals-shell.html)
// 1) the development mock reproduces every worked check in the doc; 2) the website server against a fake CRM over HTTP:
// rendering, SEO tags, caching and signed refresh, browser API routes, rate limits, outage fallback and the backup email.
import http from 'node:http'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import * as mock from '../../server/rentals-mock.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const results = []
async function t(name, fn) { try { await fn(); results.push(['PASS', name]) } catch (e) { results.push(['FAIL', name, e.message]) } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const Q = async (b) => (await mock.call('POST', '/rentals/quote', b)).body
const fence = { slug: 'temporary-fencing', start: '2027-05-03', end: '2027-05-30', linearFeet: 235, transport: { delivery: 'odp', pickup: 'odp' }, services: ['install', 'dismantle'], deliveryAddress: { postalCode: 'K2S 1A1' } }
const bob = { slug: 'bobcat-mt85', start: '2027-05-07', end: '2027-05-10', startTime: '16:00', endTime: '07:30', accessories: [{ code: 'auger' }], protection: { choice: 'waiver', level: 'standard' }, transport: { delivery: 'odp', pickup: 'odp' }, deliveryAddress: { postalCode: 'K2S 1A1' } }

// ---------- 1) mock = doc worked checks ----------
await t('doc 1: panels = ceiling(feet / 10)', async () => { for (const [ft, n] of [[95, 10], [125, 13], [235, 24], [500, 50]]) assert.equal((await Q({ ...fence, linearFeet: ft, services: [] })).units, n) })
await t('doc 2: fencing transport tiers per leg; customer collects and returns = $0', async () => {
  for (const [n, a] of [[10, 125], [11, 200], [20, 200], [21, 300], [30, 300], [50, 500], [100, 750], [101, 755], [200, 1250]]) assert.equal((await Q({ ...fence, linearFeet: n * 10, services: [] })).lines.find((l) => l.code === 'delivery').amount, a, n + ' panels')
  const c = await Q({ ...fence, transport: { delivery: 'customer', pickup: 'customer' }, services: [] }); assert.ok(!c.lines.some((l) => /delivery|pickup/.test(l.code)))
})
await t('doc 3: each transport leg priced on its own', async () => {
  assert.deepEqual((await Q({ ...fence, transport: { delivery: 'odp', pickup: 'customer' }, services: [] })).lines.map((l) => l.code), ['rental', 'delivery'])
  assert.deepEqual((await Q({ ...fence, transport: { delivery: 'customer', pickup: 'odp' }, services: [] })).lines.map((l) => l.code), ['rental', 'pickup'])
})
await t('doc 4: 30 km adds 5 km x $3 per leg; unmeasurable address = custom_quote', async () => {
  assert.deepEqual((await Q({ ...fence, deliveryAddress: { postalCode: 'K0A 1A0' } })).lines.filter((l) => /distance/.test(l.code)).map((l) => l.amount), [15, 15])
  assert.equal((await Q({ ...fence, deliveryAddress: { postalCode: 'H2X 1Y4' } })).transport.status, 'custom_quote')
})
await t('doc 5: worked totals $2,254.35, $2,955.00 and $882.76', async () => {
  const a = await Q(fence); assert.deepEqual([a.subtotal, a.hst, a.totalWithHst], [1995, 259.35, 2254.35])
  const g = await Q({ ...fence, accessories: [{ code: 'ped_gate', qty: 1 }] }); assert.deepEqual([g.subtotal, g.hst, g.totalWithHst, g.reservationDeposit], [2020, 262.6, 2282.6, 570.65])
  const l = await Q({ ...fence, end: '2027-10-31', longTerm: true }); assert.equal(l.subtotal, 2955); assert.equal(l.recurring.amount, 360); assert.equal(l.recurring.months, 6)
  const b = await Q(bob); assert.deepEqual([b.durationLabel, b.subtotal, b.hst, b.totalWithHst, b.reservationDeposit], ['Weekend', 781.2, 101.56, 882.76, 220.69])
})
await t('doc 6: longer never cheaper, 1 to 120 days', async () => {
  for (const base of [{ slug: 'dump-trailer-12ft', protection: { choice: 'waiver' } }, { ...fence, services: [], transport: {} }, { slug: 'mobile-sauna', protection: { choice: 'waiver' } }]) {
    let prev = 0
    for (let d = 1; d <= 120; d++) { const end = new Date(Date.UTC(2027, 4, 3 + d - 1)).toISOString().slice(0, 10); const x = await Q({ ...base, start: '2027-05-03', end }); assert.ok(x.subtotal >= prev - 1e-9, `${base.slug} day ${d}`); prev = x.subtotal }
  }
})
await t('doc 7/8: excavator is request-only and coming soon; fencing blocked through Mar 31; holds refused', async () => {
  const x = await Q({ slug: 'mini-excavator-3-5-ton', start: '2027-05-03', end: '2027-05-04', protection: { choice: 'waiver' } }); assert.equal(x.bookingMode, 'request'); assert.equal(x.available, false)
  const f = await Q({ ...fence, start: '2027-03-30', end: '2027-04-02' }); assert.equal(f.available, false); assert.match(f.availabilityNote, /April 1, 2027/)
  const av = (await mock.call('GET', '/rentals/products/temporary-fencing/availability?from=2027-03-30&to=2027-04-02')).body.days
  assert.deepEqual(av.map((d) => d.state), ['unavailable', 'unavailable', 'available', 'available'])
  assert.equal((await mock.call('POST', '/rentals/holds', {})).body.error.code, 'booking_disabled')
})
await t('v1.1: weekend window, 1-day minimum, waiver, own insurance, cleaning, after-return charges, add-ons', async () => {
  assert.equal((await Q({ ...bob, startTime: '14:00' })).durationLabel !== 'Weekend', true)
  assert.equal((await Q({ ...bob, endTime: '09:00' })).durationLabel !== 'Weekend', true)
  assert.equal((await Q({ ...bob, start: '2027-05-04', end: '2027-05-04', startTime: '08:00', endTime: '12:00' })).lines[0].amount, 290)
  assert.equal((await Q({ ...bob, protection: null })).error.code, 'validation_failed')
  assert.equal((await Q(bob)).lines.find((l) => l.code === 'waiver').amount, 46.2)
  assert.equal((await Q({ ...bob, protection: { choice: 'waiver', level: 'premium' } })).lines.find((l) => l.code === 'waiver').amount, 69.3)
  const own = await Q({ ...bob, protection: { choice: 'own_insurance' } }); assert.ok(!own.lines.some((l) => l.code === 'waiver')); assert.equal(own.bookingMode, 'approval')
  assert.ok(!(await Q(bob)).lines.some((l) => l.code === 'cleaning')); assert.equal((await Q({ ...bob, services: ['cleaning'] })).lines.find((l) => l.code === 'cleaning').amount, 95)
  const b = await Q(bob); assert.deepEqual(b.afterReturnCharges.map((a) => a.code), ['fuel', 'run_hours']); assert.ok(!b.lines.some((l) => /fuel|run_hours|environment/.test(l.code)))
  assert.equal((await Q({ ...fence, accessories: [{ code: 'privacy' }] })).error.code, 'validation_failed')
  for (const p of mock._seed.products) assert.ok(Array.isArray(p.accessories), p.slug + ' has add-ons')
})

// ---------- 2) website server against a fake CRM over HTTP ----------
const CRM_PORT = 3993, WEB_PORT = 3995, BREVO_PORT = 3994, KEY = 'test-crm-key-' + crypto.randomBytes(4).toString('hex'), SECRET = 'rev-secret'
const crmLog = []; let crmDown = false
const extra = { products: [], patch: {} } // publish / price changes made "in the CRM"
const crm = http.createServer(async (req, res) => {
  let raw = ''; for await (const c of req) raw += c
  crmLog.push({ method: req.method, url: req.url, headers: req.headers, body: raw ? JSON.parse(raw) : null })
  if (crmDown) { req.socket.destroy(); return }
  if (req.headers.authorization !== 'Bearer ' + KEY) { res.writeHead(401, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ error: { code: 'unauthorized', message: 'bad key', details: {} } })) }
  const p = req.url.replace(/^\/api\/public\/v1/, '')
  const r = await mock.call(req.method, p, raw ? JSON.parse(raw) : undefined, { 'Idempotency-Key': req.headers['idempotency-key'] })
  let body = r.body
  if (p === '/rentals/products' && r.status === 200) body = { ...body, products: [...body.products.map((x) => ({ ...x, ...(extra.patch[x.slug] || {}) })), ...extra.products] }
  const m = /^\/rentals\/products\/([a-z0-9-]+)$/.exec(p)
  if (m && extra.products.find((x) => x.slug === m[1])) { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ ...extra.products.find((x) => x.slug === m[1]), description: '<p>New test product</p>' })) }
  if (m && r.status === 200 && extra.patch[m[1]]) body = { ...body, ...extra.patch[m[1]] }
  const status = r.status === 200 && p === '/rentals/requests' && req.method === 'POST' ? 201 : r.status // the real CRM answers creates with 201
  res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body))
}).listen(CRM_PORT)
const brevo = []
const fakeBrevo = http.createServer(async (req, res) => { let raw = ''; for await (const c of req) raw += c; brevo.push({ url: req.url, body: raw ? JSON.parse(raw) : null }); res.writeHead(201, { 'content-type': 'application/json' }); res.end('{"messageId":"x"}') }).listen(BREVO_PORT)

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rentals-'))
const shell = path.join(ROOT, 'rentals-shell.html')
if (!fs.existsSync(shell)) { console.error('Run a production build first (rentals-shell.html missing)'); process.exit(1) }
function startWeb(env, port) {
  const child = spawn('node', [path.join(ROOT, 'server/api.mjs')], { env: { ...process.env, API_PORT: String(port), RENTALS_SHELL: shell, RENTALS_404: path.join(ROOT, 'dist/404.html'), BREVO_API_KEY: 'xkeysib-test', BREVO_BASE: `http://127.0.0.1:${BREVO_PORT}`, LEAD_TO: 'office@example.test', PI_SECRET: 'x', PI_DB: path.join(ROOT, 'tests/property-insights/fixture.json.gz'), LEADS_DIR: '', JOBBER_CLIENT_ID: '', ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
  child.stderr.on('data', () => {}); child.stdout.on('data', () => {})
  return child
}
const web = startWeb({ ODP_CRM_API_URL: `http://127.0.0.1:${CRM_PORT}/api/public/v1`, ODP_CRM_API_KEY: KEY, ODP_CRM_REVALIDATE_SECRET: SECRET, RENTALS_LAST_GOOD_FILE: path.join(tmp, 'last-good.json') }, WEB_PORT)
const B = `http://127.0.0.1:${WEB_PORT}`
for (let i = 0; i < 50; i++) { try { await fetch(B + '/api/health'); break } catch { await sleep(100) } }
const get = async (u, ip = '10.0.0.1') => { const r = await fetch(B + u, { headers: { 'x-real-ip': ip } }); return { status: r.status, text: await r.text(), headers: r.headers } }
const post = async (u, body, { ip = '10.0.0.2', headers = {} } = {}) => { const r = await fetch(B + u, { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }); let j = null; try { j = await r.json() } catch {} return { status: r.status, j, headers: r.headers } }
const sign = (body, ts = Math.floor(Date.now() / 1000)) => ({ 'x-odp-timestamp': String(ts), 'x-odp-signature': crypto.createHmac('sha256', SECRET).update(ts + '.' + body).digest('hex') })

await t('pages: marketplace, category and product render from CRM data, inside the site header and footer', async () => {
  const m = await get('/rentals'); assert.equal(m.status, 200)
  for (const name of ['Temporary Construction Fencing', '12&#39; x 6&#39; Hydraulic Dump Trailer', 'Bobcat MT85 Mini Track Loader', 'Portable Mobile Sauna']) assert.ok(m.text.includes(name), name)
  assert.match(m.text, /site-header/); assert.match(m.text, /<footer/); assert.match(m.text, /assets\/rentals\.js\?v=/)
  assert.ok(!m.text.includes('@@R_'), 'no placeholders left')
  assert.ok(!m.text.includes(KEY) && !m.text.includes(String(CRM_PORT)), 'no CRM key or address in the page')
  const c = await get('/rentals/trailers'); assert.equal(c.status, 200); assert.match(c.text, /Enclosed Trailer/); assert.ok(!c.text.includes('Bobcat MT85 Mini Track Loader</a></h3>'))
  const p = await get('/rentals/temporary-fencing'); assert.equal(p.status, 200)
  assert.match(p.text, /<title>Temporary Fence Rental Ottawa/); assert.match(p.text, /<link rel="canonical" href="https:\/\/www\.ottawadeckpro\.ca\/rentals\/temporary-fencing"/)
  assert.match(p.text, /"@type":"Product"/); assert.match(p.text, /"lowPrice":"25\.00"/); assert.match(p.text, /"@type":"BreadcrumbList"/)
  assert.match(p.text, /Get a rental price/); assert.ok(!/href="\/contacts#estimate"[^>]*>Get a free estimate/.test(p.text), 'header CTA points at rental pricing')
  assert.ok(crmLog.every((l) => l.headers.authorization === 'Bearer ' + KEY), 'every CRM call carries the key')
})
await t('pages: unknown and reserved slugs are real 404s; trailing slash and POST handled', async () => {
  assert.equal((await get('/rentals/not-a-product')).status, 404)
  assert.equal((await get('/rentals/booking')).status, 404)
  assert.equal((await get('/rentals/a/b/c')).status, 404)
  assert.equal((await fetch(B + '/rentals', { method: 'POST' })).status, 405)
})
await t('sitemap: rentals, categories and indexable products; robots noindex when the CRM says indexable: false', async () => {
  const s = await get('/rentals/sitemap.xml'); assert.equal(s.status, 200); assert.match(s.text, /<loc>https:\/\/www\.ottawadeckpro\.ca\/rentals\/bobcat-mt85<\/loc>/); assert.match(s.text, /\/rentals\/trailers</)
  extra.patch['mobile-sauna'] = { seo: { title: 'Sauna', description: 'd', indexable: false } }
  const body = '{"reason":"seo"}'; assert.equal((await post('/api/rentals/revalidate', body, { headers: sign(body) })).status, 200)
  assert.match((await get('/rentals/mobile-sauna')).text, /<meta name="robots" content="noindex, follow"/)
  assert.ok(!(await get('/rentals/sitemap.xml')).text.includes('/rentals/mobile-sauna<'))
  delete extra.patch['mobile-sauna']
})
await t('CRM changes show without a redeploy: new product, new price, new photo (signed refresh); bad or replayed signatures rejected', async () => {
  extra.products.push({ slug: 'test-heater', category: 'earthmoving', name: 'Test Heater', shortSpecs: [], cardImage: { url: '/img/rentals/new-photo.webp', alt: 'heater', width: 800, height: 600 }, published: true, featured: false, sort: 9, status: 'available', nextAvailableDate: null, bookingMode: 'request', pricingModel: 'packages', displayPrices: [{ code: '1d', label: '1 day', amount: 77 }], priceOnRequest: false, seo: { title: 'Test Heater Rental', description: 'x', indexable: true } })
  extra.patch['dump-trailer-12ft'] = { displayPrices: [{ code: '1d', label: '1 day', amount: 199 }], cardImage: { url: '/img/rentals/swapped.webp', alt: 'x', width: 800, height: 600 } }
  const body = '{"reason":"update"}'
  assert.equal((await post('/api/rentals/revalidate', body, { headers: { 'x-odp-timestamp': String(Math.floor(Date.now() / 1000)), 'x-odp-signature': 'bad' } })).status, 401)
  assert.equal((await post('/api/rentals/revalidate', body, { headers: sign(body, Math.floor(Date.now() / 1000) - 360) })).status, 401, 'replayed 6 minutes later')
  assert.equal((await post('/api/rentals/revalidate', body, { headers: sign(body) })).status, 200)
  const m = await get('/rentals'); assert.match(m.text, /Test Heater/); assert.match(m.text, /\$199/); assert.match(m.text, /swapped\.webp/)
  assert.equal((await get('/rentals/test-heater')).status, 200)
  extra.products.length = 0; delete extra.patch['dump-trailer-12ft']; await post('/api/rentals/revalidate', body, { headers: sign(body) })
})
await t('browser API: quote forwarded unchanged and never cached; CRM error text never shown', async () => {
  const n = crmLog.length
  const a = await post('/api/rentals/quote', fence); assert.equal(a.status, 200); assert.equal(a.j.totalWithHst, 2254.35)
  const b = await post('/api/rentals/quote', fence); assert.equal(b.status, 200); assert.notEqual(a.j.quoteToken, b.j.quoteToken)
  assert.equal(crmLog.slice(n).filter((l) => l.url.endsWith('/rentals/quote')).length, 2)
  const bad = await post('/api/rentals/quote', { ...bob, protection: null }); assert.equal(bad.status, 422); assert.deepEqual(bad.j.error, { code: 'validation_failed', fields: ['protection'] })
  assert.equal((await post('/api/rentals/quote', { slug: '../etc' })).status, 422)
  assert.equal((await post('/api/rentals/quote', '{bad json')).status, 400)
})
await t('browser API: street + city reach the CRM even with no postal code', async () => {
  await post('/api/rentals/quote', { ...fence, deliveryAddress: { street: '1 Main St', city: 'Arnprior', postalCode: '' } }, { ip: '10.7.7.7' })
  const sent = crmLog.filter((l) => l.url.endsWith('/rentals/quote')).pop().body.deliveryAddress
  assert.deepEqual(sent, { street: '1 Main St', city: 'Arnprior', postalCode: '' })
})
await t('browser API: availability via the CRM; holds, agreements, uploads and reservations stay off in Phase 1', async () => {
  const r = await fetch(B + '/api/rentals/products/temporary-fencing/availability?from=2027-03-31&to=2027-04-01'); const j = await r.json()
  assert.deepEqual(j.days.map((d) => d.state), ['unavailable', 'available'])
  for (const u of ['/api/rentals/holds', '/api/rentals/reservations', '/api/rentals/uploads']) assert.equal((await post(u, {})).status, 403)
})
await t('rate limit: 30 quote calls per minute per visitor', async () => {
  let last
  for (let i = 0; i < 31; i++) last = await post('/api/rentals/quote', { ...fence, services: [] }, { ip: '10.9.9.9' })
  assert.equal(last.status, 429); assert.ok(last.headers.get('retry-after'))
})
await t('requests: contact details, attribution, submission page, visitor IP and Idempotency-Key reach the CRM; same key = same request', async () => {
  const q = await post('/api/rentals/quote', fence)
  const key = crypto.randomUUID()
  const payload = { type: 'quote', slug: 'temporary-fencing', quoteToken: q.j.quoteToken, start: fence.start, end: fence.end, linearFeet: 235, projectType: 'commercial', customer: { name: 'Sam Contractor', company: 'Build Co', email: 'sam@example.test', phone: '' }, notes: 'Gate on the east side', marketingConsent: false, attribution: { utm_source: 'google', gclid: 'abc123', landing_page: '/rentals' }, page: '/rentals/temporary-fencing' }
  const r1 = await post('/api/rentals/requests', payload, { ip: '10.4.4.4', headers: { 'Idempotency-Key': key } })
  const r2 = await post('/api/rentals/requests', payload, { ip: '10.4.4.4', headers: { 'Idempotency-Key': key } })
  assert.equal(r1.status, 200); assert.match(r1.j.requestId, /^RQ-\d+/); assert.equal(r2.j.requestId, r1.j.requestId)
  const sent = crmLog.filter((l) => l.url.endsWith('/rentals/requests')).pop()
  assert.equal(sent.headers['idempotency-key'], key); assert.equal(sent.headers['x-forwarded-for'], '10.4.4.4')
  assert.equal(sent.body.attribution.gclid, 'abc123'); assert.equal(sent.body.attribution.submission_page, '/rentals/temporary-fencing'); assert.equal(sent.body.customer.company, 'Build Co'); assert.equal(sent.body.marketingConsent, false)
  assert.equal(brevo.length, 0, 'the website sent no email')
})
await t('requests: missing contact details rejected locally; spam trap never reaches the CRM', async () => {
  const bad = await post('/api/rentals/requests', { type: 'quote', slug: 'temporary-fencing', customer: { name: 'X' } }, { ip: '10.5.5.5' })
  assert.equal(bad.status, 422); assert.deepEqual(bad.j.error.fields, ['customer.email'])
  const n = crmLog.length
  const spam = await post('/api/rentals/requests', { type: 'quote', slug: 'temporary-fencing', customer: { name: 'Bot', email: 'b@x.co' }, company_website: 'http://spam' }, { ip: '10.5.5.6' })
  assert.equal(spam.status, 200); assert.equal(crmLog.length, n)
})
await t('CRM outage: pages from the last good copy with prices hidden; quote 503; request emailed to the office as a backup', async () => {
  await get('/rentals/bobcat-mt85') // make sure a good copy exists
  crmDown = true
  const body = '{"reason":"down"}'; await post('/api/rentals/revalidate', body, { headers: sign(body) }) // drop the 60 s cache
  const m = await get('/rentals'); assert.equal(m.status, 200); assert.match(m.text, /temporarily unavailable/); assert.match(m.text, /Call 613-639-1744 or request a quote/); assert.ok(!m.text.includes('$1,045'))
  const p = await get('/rentals/bobcat-mt85'); assert.equal(p.status, 200); assert.match(p.text, /Live pricing is temporarily unavailable/); assert.ok(!p.text.includes('"lowPrice"'), 'no price in structured data either')
  const q = await post('/api/rentals/quote', fence, { ip: '10.6.6.6' }); assert.equal(q.status, 503)
  const r = await post('/api/rentals/requests', { type: 'waitlist', slug: 'bobcat-mt85', customer: { name: 'Pat Owner', email: 'pat@example.test' }, datesText: 'May 7 to 10' }, { ip: '10.6.6.7' })
  assert.equal(r.status, 503); assert.equal(r.j.error.code, 'crm_unreachable'); assert.equal(r.j.error.backup, true)
  assert.equal(brevo.length, 1); assert.match(brevo[0].body.subject, /^CRM unreachable: rental waitlist from Pat Owner/); assert.equal(brevo[0].body.to[0].email, 'office@example.test'); assert.match(brevo[0].body.htmlContent, /pat@example\.test/)
  crmDown = false
})
await t('last good copy older than 24 hours is never used; unconfigured production shows unavailable, never mock data', async () => {
  const lgf = path.join(tmp, 'old.json'); fs.writeFileSync(lgf, JSON.stringify({ products: { at: Date.now() - 25 * 3600000, body: mock._seed }, items: {} }))
  const w2 = startWeb({ ODP_CRM_API_URL: 'http://127.0.0.1:3992/api/public/v1', ODP_CRM_API_KEY: KEY, RENTALS_LAST_GOOD_FILE: lgf }, 3996)
  const w3 = startWeb({ ODP_CRM_API_URL: '', RAILWAY_ENVIRONMENT: 'production' }, 3997)
  try {
    for (let i = 0; i < 50; i++) { try { await fetch('http://127.0.0.1:3996/api/health'); await fetch('http://127.0.0.1:3997/api/health'); break } catch { await sleep(100) } }
    const a = await fetch('http://127.0.0.1:3996/rentals'); assert.equal(a.status, 503); assert.ok(!(await a.text()).includes('Bobcat MT85 Mini Track Loader'))
    const b = await fetch('http://127.0.0.1:3997/rentals'); const bt = await b.text(); assert.equal(b.status, 503); assert.match(bt, /briefly unavailable/); assert.ok(!bt.includes('Bobcat'))
    const h = await (await fetch('http://127.0.0.1:3997/api/health')).json(); assert.equal(h.rentals.mode, 'not_configured')
  } finally { w2.kill(); w3.kill() }
})

web.kill(); crm.close(); fakeBrevo.close()
for (const r of results) console.log(r[0], '|', r[1], r[2] ? '-> ' + r[2] : '')
const failed = results.filter((r) => r[0] === 'FAIL').length
console.log(`${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)
