// Rentals storefront (handoff doc v1.1): server-rendered /rentals pages and the browser's /api/rentals/* routes.
// The browser only ever talks to these routes; rentals-crm.mjs is the only code that talks to the CRM.
// The website never prices, books, emails customers or adds anyone to a list. One exception: if a quote request can't reach the CRM
// after a retry, its details are emailed to the office as a backup ("CRM unreachable").
import fs from 'node:fs'
import crypto from 'node:crypto'
import * as crm from './rentals-crm.mjs'
import * as pages from './rentals-pages.mjs'

const ORIGIN = 'https://www.ottawadeckpro.ca'
const PHONE = '613-639-1744'
const RESERVED = new Set(['booking', 'api', 'search', 'sitemap', 'sitemap.xml'])
const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// ---------- page shell (header, footer, styles and tracking from the static build) ----------
let shell = null, shellAt = 0
function readFirst(list) { for (const u of list) { try { return { text: fs.readFileSync(u, 'utf8'), file: u } } catch {} } return null }
function getShell() {
  if (shell && Date.now() - shellAt < 60000) return shell
  const s = readFirst([process.env.RENTALS_SHELL, new URL('./rentals-shell.html', import.meta.url), new URL('../rentals-shell.html', import.meta.url)].filter(Boolean))
  if (!s) throw new Error('rentals-shell.html not found (run the production build)')
  shell = s.text; shellAt = Date.now(); return shell
}
function notFoundHtml() {
  const s = readFirst([process.env.RENTALS_404, '/srv/404.html', new URL('../dist/404.html', import.meta.url)].filter(Boolean))
  return s ? s.text : '<!DOCTYPE html><title>Page not found</title><h1>Page not found</h1>'
}
const assetVersion = (html) => (/assets\/site\.js\?v=([\w-]+)/.exec(html) || [])[1] || ''
function renderShell({ title, desc, canonical, robots = 'index, follow', og, ld = [], main, cta = '/rentals#catalogue' }) {
  let h = getShell()
  // on rentals pages the header and phone-bar button leads to rental pricing, not the deck estimate form
  h = h.replace(/<a href="\/contacts#estimate"([^>]*)>Get a free estimate/g, (m, attrs) => `<a href="${cta}"${attrs}>Get a rental price`)
  const ldJson = ld.map((o) => JSON.stringify(o).replace(/</g, '\\u003c')).join('</script><script type="application/ld+json">')
  const v = assetVersion(h)
  const script = `<script src="/assets/rentals.js${v ? '?v=' + v : ''}" defer></script>`
  const rep = { '@@R_TITLE@@': pages.esc(title), '@@R_DESC@@': pages.esc(desc || ''), '@@R_CANON@@': pages.esc(canonical), '@@R_ROBOTS@@': robots, '@@R_OG@@': pages.esc(og ? pages.abs(og) : ORIGIN + '/img/ottawa-deck-pro-logo-96.webp') }
  for (const [k, val] of Object.entries(rep)) h = h.split(k).join(val)
  h = h.replace('@@R_LD@@', ldJson || '{}')
  return h.replace('@@R_MAIN@@', main + script)
}
function sendHtml(res, status, html, method) {
  res.writeHead(status, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' })
  res.end(method === 'HEAD' ? undefined : html)
}
const json = (res, status, obj, extra = {}) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...extra }); res.end(JSON.stringify(obj)) }

// ---------- rate limits (per visitor IP) ----------
const hits = new Map()
function over(ip, bucket, max, windowMs) {
  const k = bucket + ':' + ip, now = Date.now()
  const list = (hits.get(k) || []).filter((t) => now - t < windowMs); list.push(now); hits.set(k, list)
  if (hits.size > 20000) for (const [kk, l] of hits) if (!l.some((t) => now - t < 3600000)) hits.delete(kk)
  return list.length > max
}
async function readJson(req, limit = 64 * 1024) {
  let size = 0; const chunks = []
  for await (const c of req) { size += c.length; if (size > limit) throw Object.assign(new Error('too large'), { status: 413 }); chunks.push(c) }
  const raw = Buffer.concat(chunks).toString('utf8')
  try { return { raw, body: raw ? JSON.parse(raw) : {} } } catch { throw Object.assign(new Error('bad json'), { status: 400 }) }
}
const str = (v, n = 200) => (typeof v === 'string' ? v.trim().slice(0, n) : '')
const dateOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '')
/** The browser sees plain, safe errors only: a code and the field names, never the CRM's message text. */
const ok2xx = (r) => r && r.status >= 200 && r.status < 300 // the CRM answers creates with 201
function relay(res, r) {
  if (ok2xx(r)) return json(res, 200, r.body)
  const code = r.body?.error?.code || (r.status >= 500 ? 'server_error' : 'unknown')
  const out = { error: { code, fields: Object.keys(r.body?.error?.details || {}).slice(0, 10) } }
  if (code === 'not_available' && r.body?.error?.details?.nextAvailable) out.error.nextAvailable = r.body.error.details.nextAvailable
  const extra = r.status === 429 && r.retryAfter ? { 'retry-after': String(r.retryAfter) } : {}
  return json(res, r.status === 503 || !r.status ? 503 : r.status, out, extra)
}

// ---------- backup email when the CRM can't take a request ----------
function brevoKey() { const raw = String(process.env.BREVO_API_KEY || '').trim(); if (!raw || raw.startsWith('xkeysib-')) return raw; try { const j = JSON.parse(Buffer.from(raw, 'base64').toString('utf8')); return j.api_key || raw } catch { return raw } }
async function backupEmail(reqBody) {
  const key = brevoKey(); if (!key) { console.error('rentals backup email skipped: no BREVO_API_KEY'); return false }
  const to = (process.env.LEAD_TO || 'hello@ottawadeckpro.ca').split(',').map((s) => s.trim()).filter(Boolean)
  const c = reqBody.customer || {}
  const rows = [['Type', reqBody.type === 'waitlist' ? 'Waitlist' : 'Quote request'], ['Product', reqBody.slug], ['Dates', [reqBody.start, reqBody.end].filter(Boolean).join(' to ') || reqBody.datesText || ''], ['Linear feet', reqBody.linearFeet || ''], ['Name', c.name], ['Company', c.company], ['Email', c.email], ['Phone', c.phone], ['Project address', [reqBody.projectAddress?.street, reqBody.projectAddress?.city, reqBody.projectAddress?.postalCode].filter(Boolean).join(', ')], ['Project type', reqBody.projectType], ['Notes', reqBody.notes], ['Marketing consent', reqBody.marketingConsent ? 'Yes' : 'No'], ['Landing page', reqBody.attribution?.landing_page], ['Source', [reqBody.attribution?.utm_source, reqBody.attribution?.utm_medium, reqBody.attribution?.utm_campaign].filter(Boolean).join(' / ')]].filter(([, v]) => v)
  const html = `<p style="font:600 13px Arial;color:#b42318;letter-spacing:.06em">CRM UNREACHABLE: RENTAL REQUEST BACKUP</p><p style="font:14px Arial">This request could not be saved in the CRM. Add it to the CRM by hand and reply to the customer.</p><table style="font:14px Arial;border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#666;vertical-align:top">${pages.esc(k)}</td><td style="padding:6px 0">${pages.esc(v)}</td></tr>`).join('')}</table>`
  try {
    const r = await fetch((process.env.BREVO_BASE || 'https://api.brevo.com/v3') + '/smtp/email', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ sender: { name: 'Ottawa Deck Pro Website', email: process.env.MAIL_FROM || 'hello@ottawadeckpro.ca' }, to: to.map((email) => ({ email })), ...(c.email ? { replyTo: { email: c.email, name: c.name || c.email } } : {}), subject: `CRM unreachable: rental ${reqBody.type === 'waitlist' ? 'waitlist' : 'quote request'} from ${c.name || 'a visitor'}`.slice(0, 180), htmlContent: html, tags: ['rentals-crm-unreachable'] }) })
    if (!r.ok) throw new Error('Brevo ' + r.status)
    return true
  } catch (e) { console.error('rentals backup email failed', e.message); return false }
}

// ---------- browser API ----------
const ATTR = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'landing_page', 'submission_page', 'referrer', 'first_seen_at', 'reported_source']
function quoteBody(b) {
  const out = { slug: str(b.slug, 80), start: dateOk(b.start) ? b.start : null, end: dateOk(b.end) ? b.end : null, startTime: /^\d{2}:\d{2}$/.test(b.startTime || '') ? b.startTime : null, endTime: /^\d{2}:\d{2}$/.test(b.endTime || '') ? b.endTime : null, longTerm: b.longTerm === true }
  out.quantity = Number.isInteger(b.quantity) && b.quantity > 0 ? b.quantity : null
  out.linearFeet = Number(b.linearFeet) > 0 ? Math.min(100000, Number(b.linearFeet)) : null
  const leg = (v) => (v === 'odp' || v === 'customer' ? v : 'odp')
  out.transport = { delivery: leg(b.transport?.delivery), pickup: leg(b.transport?.pickup) }
  out.services = (Array.isArray(b.services) ? b.services : []).map((s) => str(s, 40)).filter(Boolean).slice(0, 20)
  out.accessories = (Array.isArray(b.accessories) ? b.accessories : []).map((a) => ({ code: str(a?.code, 40), qty: Math.max(1, Math.min(500, Number(a?.qty) || 1)) })).filter((a) => a.code).slice(0, 20)
  const pr = b.protection
  out.protection = pr?.choice === 'waiver' ? { choice: 'waiver', level: str(pr.level, 40) || undefined } : pr?.choice === 'own_insurance' ? { choice: 'own_insurance' } : null
  const a = b.deliveryAddress || {}
  out.deliveryAddress = { street: str(a.street, 160), city: str(a.city, 80), postalCode: str(a.postalCode, 10).toUpperCase() }
  return out
}
function requestBody(b, ip) {
  const c = b.customer || {}
  const attr = Object.fromEntries(ATTR.map((k) => [k, str(b.attribution?.[k], 300)]))
  if (!attr.submission_page) attr.submission_page = str(b.page, 300)
  return {
    type: b.type === 'waitlist' ? 'waitlist' : 'quote', slug: str(b.slug, 80), quoteToken: str(b.quoteToken, 200) || null,
    start: dateOk(b.start) ? b.start : null, end: dateOk(b.end) ? b.end : null,
    linearFeet: Number(b.linearFeet) > 0 ? Math.min(100000, Number(b.linearFeet)) : null, quantity: Number.isInteger(b.quantity) && b.quantity > 0 ? b.quantity : null,
    projectType: ['residential_renovation', 'new_construction', 'commercial', 'event', 'other'].includes(b.projectType) ? b.projectType : null,
    customer: { name: str(c.name, 120), company: str(c.company, 120), email: str(c.email, 160), phone: str(c.phone, 40) },
    projectAddress: { street: str(b.projectAddress?.street, 160), city: str(b.projectAddress?.city, 80), postalCode: str(b.projectAddress?.postalCode, 10).toUpperCase() },
    notes: [str(b.notes, 2000), str(b.datesText, 120) ? 'Dates: ' + str(b.datesText, 120) : ''].filter(Boolean).join('\n'),
    marketingConsent: b.marketingConsent === true,
    attribution: attr,
  }
}

async function api(req, res, route, ip) {
  if (route === '/api/rentals/revalidate' && req.method === 'POST') {
    const { raw } = await readJson(req, 16 * 1024)
    if (!crm.verifyRevalidate(req.headers, raw)) return json(res, 401, { error: { code: 'unauthorized' } })
    crm.clearCache(); return json(res, 200, { ok: true })
  }
  if (req.method === 'GET' && route === '/api/rentals/products') {
    if (over(ip, 'read', 120, 60000)) return json(res, 429, { error: { code: 'rate_limited' } }, { 'retry-after': '30' })
    const r = await crm.read('/rentals/products')
    if (r.status !== 200) return relay(res, r)
    const body = r.stale ? { ...r.body, stale: true, products: r.body.products.map((p) => ({ ...p, displayPrices: [], priceOnRequest: true })) } : r.body
    return json(res, 200, body)
  }
  let m
  if (req.method === 'GET' && (m = /^\/api\/rentals\/products\/([a-z0-9-]+)\/availability$/.exec(route))) {
    if (over(ip, 'read', 120, 60000)) return json(res, 429, { error: { code: 'rate_limited' } }, { 'retry-after': '30' })
    const q = new URL(req.url, 'http://x').searchParams
    if (!dateOk(q.get('from')) || !dateOk(q.get('to'))) return json(res, 422, { error: { code: 'validation_failed', fields: ['from', 'to'] } })
    const r = await crm.read(`/rentals/products/${m[1]}/availability?from=${q.get('from')}&to=${q.get('to')}`, { kind: 'availability' })
    return relay(res, r)
  }
  if (req.method === 'POST' && route === '/api/rentals/quote') {
    if (over(ip, 'quote', 30, 60000)) return json(res, 429, { error: { code: 'rate_limited' } }, { 'retry-after': '20' })
    const { body } = await readJson(req)
    const qb = quoteBody(body)
    if (!slugRe.test(qb.slug)) return json(res, 422, { error: { code: 'validation_failed', fields: ['slug'] } })
    const r = await crm.write('/rentals/quote', qb, { timeout: 5000 })
    return relay(res, r)
  }
  if (req.method === 'POST' && route === '/api/rentals/requests') {
    if (over(ip, 'request', 6, 60000) || over(ip, 'request-day', 40, 86400000)) return json(res, 429, { error: { code: 'rate_limited' } }, { 'retry-after': '60' })
    const { body } = await readJson(req)
    if (str(body.company_website)) return json(res, 200, { requestId: 'RQ-0', status: 'received' }) // spam trap
    const rb = requestBody(body, ip)
    const fields = []
    if (!slugRe.test(rb.slug)) fields.push('slug')
    if (!rb.customer.name) fields.push('customer.name')
    if (!rb.customer.email && !rb.customer.phone) fields.push('customer.email')
    if (rb.customer.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rb.customer.email)) fields.push('customer.email')
    if (fields.length) return json(res, 422, { error: { code: 'validation_failed', fields } })
    const idem = /^[0-9a-f-]{36}$/i.test(String(req.headers['idempotency-key'] || '')) ? String(req.headers['idempotency-key']) : crypto.randomUUID()
    const r = await crm.write('/rentals/requests', rb, { idem, forwardedFor: { ip, ua: str(req.headers['user-agent'], 300) } })
    if (ok2xx(r)) return json(res, 200, r.body)
    if (r.status === 410 && rb.quoteToken) { // quote expired while they typed: send it without the token, the CRM re-prices from the details
      const r2 = await crm.write('/rentals/requests', { ...rb, quoteToken: null }, { idem: crypto.randomUUID(), forwardedFor: { ip, ua: str(req.headers['user-agent'], 300) } })
      if (ok2xx(r2)) return json(res, 200, r2.body)
    }
    if (r.status && r.status < 500 && r.status !== 503) return relay(res, r)
    const sent = await backupEmail(rb) // the CRM failed twice (write() retried once with the same key)
    console.error('rentals request: CRM unreachable, backup email', sent ? 'sent' : 'FAILED')
    return json(res, 503, { error: { code: 'crm_unreachable', backup: sent, phone: PHONE } })
  }
  if (/^\/api\/rentals\/(holds|agreements|uploads|reservations)/.test(route)) return booking(req, res, route, ip)
  return json(res, 404, { error: { code: 'not_found' } })
}

// ---------- Phase 2: holds, agreements, certificate uploads, reservations, status ----------
const RETURN_ORIGINS = new Set(['https://www.ottawadeckpro.ca', 'https://ottawadeckpro.ca', 'https://ottawadeckpro-rentals-test-production.up.railway.app'])
/** Stripe must send the visitor back to the site they booked on. Only the three allowed origins are ever sent to the CRM. */
function returnBase(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().toLowerCase()
  const o = 'https://' + host
  if (RETURN_ORIGINS.has(o)) return o
  if (process.env.RENTALS_RETURN_BASE) return process.env.RENTALS_RETURN_BASE
  return crm.usingMock() ? 'http://' + host : ORIGIN
}
const visitor = (req, ip) => ({ ip, ua: str(req.headers['user-agent'], 300) })
const idemOf = (req) => (/^[0-9a-f-]{36}$/i.test(String(req.headers['idempotency-key'] || '')) ? String(req.headers['idempotency-key']) : crypto.randomUUID())
/** Booking errors keep what the visitor needs to recover: the new quote on price_changed, the next free date on not_available, the file problem on an upload. */
function bookingRelay(res, r) {
  if (ok2xx(r)) return json(res, r.status === 201 ? 201 : 200, r.body)
  const e = r.body?.error || {}
  const code = e.code || (r.status >= 500 || !r.status ? 'server_error' : 'unknown')
  const det = e.details || {}
  const out = { error: { code, fields: Object.keys(det).slice(0, 10) } }
  if (det.quote && typeof det.quote === 'object') out.error.quote = det.quote
  if (det.nextAvailable) out.error.nextAvailable = str(det.nextAvailable, 40)
  if (det.file) out.error.file = str(String(det.file), 20)
  const extra = r.status === 429 && r.retryAfter ? { 'retry-after': String(r.retryAfter) } : {}
  return json(res, r.status >= 500 || !r.status ? 503 : r.status, out, extra)
}
const addr = (a) => ({ street: str(a?.street, 160), city: str(a?.city, 80), postalCode: str(a?.postalCode, 10).toUpperCase() })
function reservationBody(b) {
  const c = b.customer || {}, dl = b.delivery || {}, pr = b.protection || {}, ag = b.agreement || {}, sig = ag.signature || {}
  const reqs = {}
  for (const [k, v] of Object.entries(b.requirements || {}).slice(0, 20)) if (/^[a-z0-9_]{1,40}$/.test(k)) reqs[k] = str(v, 500)
  const png = typeof sig.png === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(sig.png) && sig.png.length < 400000 ? sig.png : null
  return {
    holdId: str(b.holdId, 120), quoteToken: str(b.quoteToken, 400),
    customer: { name: str(c.name, 120), company: str(c.company, 120), email: str(c.email, 160), phone: str(c.phone, 40), billingAddress: addr(c.billingAddress) },
    delivery: { method: dl.method === 'pickup' ? 'pickup' : 'delivery', address: addr(dl.address), preferredWindow: ['morning', 'afternoon', 'anytime'].includes(dl.preferredWindow) ? dl.preferredWindow : 'anytime', instructions: str(dl.instructions, 1000) },
    protection: pr.choice === 'own_insurance' ? { choice: 'own_insurance', coiUploadId: str(pr.coiUploadId, 120) } : { choice: 'waiver', level: str(pr.level, 40) },
    requirements: reqs,
    agreement: { templateId: str(ag.templateId, 80), version: str(ag.version, 60), signerName: str(ag.signerName, 120), signature: sig.type === 'typed' ? { type: 'typed', text: str(sig.text, 120), ...(png ? { png } : {}) } : { type: 'drawn', png }, agreedAt: new Date().toISOString(), consentText: str(ag.consentText, 400) },
    paymentConsent: { saveCardForSecurityDeposit: b.paymentConsent?.saveCardForSecurityDeposit === true, text: str(b.paymentConsent?.text, 400) },
    marketingConsent: b.marketingConsent === true,
    attribution: Object.fromEntries(ATTR.map((k) => [k, str(b.attribution?.[k], 300)])),
  }
}
async function readRaw(req, limit) {
  // an oversized upload is read to the end and dropped, so the visitor gets a clear answer instead of a reset connection
  let size = 0; const chunks = []
  for await (const c of req) { size += c.length; if (size <= limit) chunks.push(c) }
  if (size > limit) throw Object.assign(new Error('too large'), { status: 413 })
  return Buffer.concat(chunks)
}
async function booking(req, res, route, ip) {
  let m
  // hold: the quote the visitor is looking at, locked for 15 minutes
  if (req.method === 'POST' && route === '/api/rentals/holds') {
    if (over(ip, 'hold', 10, 60000) || over(ip, 'hold-day', 60, 86400000)) return json(res, 429, { error: { code: 'rate_limited' } }, { 'retry-after': '60' })
    const { body } = await readJson(req, 8 * 1024)
    const quoteToken = str(body.quoteToken, 400)
    if (!quoteToken) return json(res, 422, { error: { code: 'validation_failed', fields: ['quoteToken'] } })
    return bookingRelay(res, await crm.write('/rentals/holds', { quoteToken }, { idem: idemOf(req), forwardedFor: visitor(req, ip), timeout: crm.TIMEOUT.booking }))
  }
  // release: DELETE from the page, or POST .../release from sendBeacon when the tab closes
  if ((m = /^\/api\/rentals\/holds\/([A-Za-z0-9_-]{1,120})(\/release)?$/.exec(route)) && (req.method === 'DELETE' || (req.method === 'POST' && m[2]))) {
    if (over(ip, 'release', 20, 60000)) return json(res, 429, { error: { code: 'rate_limited' } })
    const r = await crm.del('/rentals/holds/' + m[1])
    return r.status === 404 || r.status === 410 ? json(res, 200, { released: true }) : bookingRelay(res, ok2xx(r) && !r.body ? { status: 200, body: { released: true } } : r)
  }
  if (req.method === 'GET' && (m = /^\/api\/rentals\/agreements\/([a-z0-9-]+)$/.exec(route))) {
    if (over(ip, 'read', 120, 60000)) return json(res, 429, { error: { code: 'rate_limited' } })
    const r = await crm.read('/rentals/agreements/' + m[1], { kind: 'live' })
    if (!ok2xx(r)) return bookingRelay(res, r)
    const a = r.body || {}
    return json(res, 200, { templateId: str(a.templateId, 80), version: str(a.version, 60), status: str(a.status, 20), title: str(a.title, 200), html: pages.safeDocHtml(a.html), summary: (Array.isArray(a.summary) ? a.summary : []).map((x) => str(x, 200)).slice(0, 20) })
  }
  // certificate of insurance: the visitor's file goes straight to the CRM, never stored here
  if (req.method === 'POST' && route === '/api/rentals/uploads') {
    if (over(ip, 'upload', 10, 3600000)) return json(res, 429, { error: { code: 'rate_limited' } }, { 'retry-after': '600' })
    const type = String(req.headers['content-type'] || '')
    if (!/^multipart\/form-data;\s*boundary=/i.test(type)) return json(res, 422, { error: { code: 'validation_failed', fields: ['file'], file: 'type' } })
    if (Number(req.headers['content-length']) > 10.5 * 1024 * 1024 * 1.5) { req.resume(); return json(res, 422, { error: { code: 'validation_failed', fields: ['file'], file: 'size' } }, { connection: 'close' }) }
    let raw
    try { raw = await readRaw(req, 10.5 * 1024 * 1024) } catch (e) { if (e.status === 413) return json(res, 422, { error: { code: 'validation_failed', fields: ['file'], file: 'size' } }); throw e }
    return bookingRelay(res, await crm.upload('/rentals/uploads', raw, type, { forwardedFor: visitor(req, ip) }))
  }
  if (req.method === 'POST' && route === '/api/rentals/reservations') {
    if (over(ip, 'reserve', 5, 60000) || over(ip, 'reserve-day', 30, 86400000)) return json(res, 429, { error: { code: 'rate_limited' } }, { 'retry-after': '60' })
    const { body } = await readJson(req, 512 * 1024)
    const rb = reservationBody(body)
    const fields = []
    if (!rb.holdId) fields.push('holdId')
    if (!rb.quoteToken) fields.push('quoteToken')
    if (!rb.customer.name) fields.push('customer.name')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rb.customer.email)) fields.push('customer.email')
    if (!rb.customer.phone) fields.push('customer.phone')
    if (rb.delivery.method === 'delivery' && !rb.delivery.address.street) fields.push('delivery.address')
    if (rb.protection.choice === 'own_insurance' && !rb.protection.coiUploadId) fields.push('protection.coiUploadId')
    if (!rb.agreement.version || !rb.agreement.signerName) fields.push('agreement')
    if (rb.agreement.signature.type === 'drawn' ? !rb.agreement.signature.png : !rb.agreement.signature.text) fields.push('agreement.signature')
    if (!rb.agreement.consentText) fields.push('agreement.consentText')
    if (!rb.paymentConsent.saveCardForSecurityDeposit) fields.push('paymentConsent')
    if (fields.length) return json(res, 422, { error: { code: 'validation_failed', fields } })
    rb.returnBaseUrl = returnBase(req)
    const r = await crm.write('/rentals/reservations', rb, { idem: idemOf(req), forwardedFor: visitor(req, ip), timeout: crm.TIMEOUT.booking })
    if (!ok2xx(r)) return bookingRelay(res, r)
    const o = r.body || {}
    const pay = o.payment && (/^https:\/\//.test(String(o.payment.checkoutUrl || '')) || crm.usingMock()) ? { checkoutUrl: o.payment.checkoutUrl, expiresAt: str(o.payment.expiresAt, 40) } : null
    return json(res, 201, { reference: str(o.reference, 40), status: str(o.status, 30), statusToken: str(o.statusToken, 200), payment: pay })
  }
  if (req.method === 'GET' && (m = /^\/api\/rentals\/reservations\/([A-Z]{2}-\d{4}-\d{1,8})$/.exec(route))) {
    if (over(ip, 'status', 60, 60000)) return json(res, 429, { error: { code: 'rate_limited' } }, { 'retry-after': '5' })
    const token = str(new URL(req.url, 'http://x').searchParams.get('token'), 200)
    if (!token) return json(res, 422, { error: { code: 'validation_failed', fields: ['token'] } })
    const r = await crm.read(`/rentals/reservations/${m[1]}?token=${encodeURIComponent(token)}`, { kind: 'live' })
    if (!ok2xx(r)) return bookingRelay(res, r)
    const o = r.body || {}
    const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null)
    return json(res, 200, { reference: str(o.reference, 40), status: str(o.status, 30), productName: str(o.productName, 120), start: str(o.start, 40), end: str(o.end, 40), paid: num(o.paid), balance: num(o.balance), agreementPdfUrl: /^https:\/\//.test(String(o.agreementPdfUrl || '')) ? o.agreementPdfUrl : null, testMode: o.testMode === true })
  }
  return json(res, 405, { error: { code: 'method_not_allowed' } })
}

// ---------- pages ----------
function sitemap(catalogue) {
  const urls = ['/rentals', ...(catalogue.categories || []).filter((c) => (catalogue.products || []).some((p) => p.published && p.category === c.slug)).map((c) => '/rentals/' + c.slug), ...(catalogue.products || []).filter((p) => p.published && p.seo?.indexable !== false).map((p) => '/rentals/' + p.slug)]
  const last = (p) => p?.updatedAt ? `<lastmod>${p.updatedAt.slice(0, 10)}</lastmod>` : ''
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${ORIGIN}${u}</loc>${last((catalogue.products || []).find((p) => '/rentals/' + p.slug === u))}</url>`).join('\n')}\n</urlset>\n`
}
async function page(req, res, route) {
  const method = req.method
  const parts = route.split('/').filter(Boolean) // ['rentals', ...]
  if (parts[1] === 'booking' && parts.length === 3 && (parts[2] === 'confirmed' || parts[2] === 'cancelled')) {
    const title = parts[2] === 'confirmed' ? 'Booking status | Ottawa Deck Pro Rentals' : 'Payment not completed | Ottawa Deck Pro Rentals'
    return sendHtml(res, 200, renderShell({ title, desc: '', canonical: ORIGIN + route, robots: 'noindex, nofollow', main: pages.bookingReturnPage(parts[2]) }), method)
  }
  if (parts.length > 2 || (parts[1] && (RESERVED.has(parts[1]) && parts[1] !== 'sitemap.xml'))) return sendHtml(res, 404, notFoundHtml(), method)
  const cat = await crm.read('/rentals/products')
  if (cat.status !== 200 || !cat.body) {
    if (parts[1] === 'sitemap.xml') { res.writeHead(503, { 'retry-after': '120' }); return res.end() }
    return sendHtml(res, 503, renderShell({ title: 'Equipment Rentals Ottawa | Ottawa Deck Pro', desc: '', canonical: ORIGIN + route, robots: 'noindex, follow', main: `<section class="bg-charcoal pb-20 pt-36 text-ivory"><div class="mx-auto max-w-[1440px] px-5 lg:px-10"><h1 class="font-display text-[clamp(2rem,4vw,3.2rem)] font-extrabold">Rentals are briefly unavailable</h1><p class="mt-4 max-w-xl text-ivory/75">Our booking system isn't responding right now. Call <a class="underline" href="tel:6136391744">${PHONE}</a> or email <a class="underline" href="mailto:hello@ottawadeckpro.ca">hello@ottawadeckpro.ca</a> and we'll help you directly.</p></div></section>` }), method)
  }
  const catalogue = cat.body, stale = !!cat.stale
  if (parts[1] === 'sitemap.xml') { res.writeHead(200, { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'no-cache' }); return res.end(method === 'HEAD' ? undefined : sitemap(catalogue)) }
  if (parts.length === 1) {
    const canonical = ORIGIN + '/rentals'
    const prods = (catalogue.products || []).filter((p) => p.published)
    const ld = [pages.breadcrumbLd([['Home', '/'], ['Rentals', '/rentals']]), { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Equipment rentals in Ottawa', itemListElement: prods.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: ORIGIN + '/rentals/' + p.slug, name: p.name })) }]
    return sendHtml(res, 200, renderShell({ title: 'Equipment Rentals Ottawa | Trailers, Fencing, Loaders | Ottawa Deck Pro', desc: 'Rent trailers, temporary fencing, mini track loaders and a mobile sauna in Ottawa. Instant online pricing, delivery and pickup across the city.', canonical, og: prods.find((p) => p.featured)?.cardImage?.url, ld, main: pages.marketplace({ catalogue, stale }) }), method)
  }
  const slug = parts[1]
  if (!slugRe.test(slug)) return sendHtml(res, 404, notFoundHtml(), method)
  const category = (catalogue.categories || []).find((c) => c.slug === slug)
  if (category) {
    const canonical = ORIGIN + '/rentals/' + slug
    const ld = [pages.breadcrumbLd([['Home', '/'], ['Rentals', '/rentals'], [category.name, '/rentals/' + slug]])]
    return sendHtml(res, 200, renderShell({ title: `${category.name} Rental Ottawa | Ottawa Deck Pro`.replace('Rentals Rental', 'Rentals'), desc: `${category.name} for rent in Ottawa with instant online pricing, delivery and pickup. Ottawa Deck Pro Rentals.`, canonical, ld, main: pages.categoryPage({ catalogue, category, stale }) }), method)
  }
  const r = await crm.read('/rentals/products/' + slug)
  if (r.status === 404 || (r.status === 200 && !r.body?.slug)) return sendHtml(res, 404, notFoundHtml(), method)
  if (r.status !== 200) return sendHtml(res, 503, notFoundHtml(), method)
  const card = (catalogue.products || []).find((p) => p.slug === slug)
  if (!card || card.published === false) return sendHtml(res, 404, notFoundHtml(), method) // listed only when the CRM publishes it
  const p = { ...card, ...r.body }
  // booking switch from the CRM (Rentals page, "Open online booking"): closed = listings and prices only, no Reserve or checkout
  const bk = r.body.booking || catalogue.booking
  p._booking = bk ? { open: bk.open === true, message: str(bk.message, 300) } : { open: true, message: '' }
  const productStale = stale || !!r.stale
  const canonical = ORIGIN + '/rentals/' + slug
  const catName = (catalogue.categories || []).find((c) => c.slug === p.category)?.name
  const ld = [pages.productLd(p, canonical, productStale), pages.breadcrumbLd([['Home', '/'], ['Rentals', '/rentals'], ...(catName ? [[catName, '/rentals/' + p.category]] : []), [p.name, '/rentals/' + slug]])]
  return sendHtml(res, 200, renderShell({ title: p.seo?.title || `${p.name} Rental Ottawa | Ottawa Deck Pro`, desc: p.seo?.description || '', canonical, robots: p.seo?.indexable === false ? 'noindex, follow' : 'index, follow', og: p.seo?.ogImage || p.cardImage?.url, ld, cta: '#quote', main: pages.productPage({ p, catalogue, stale: productStale }) }), method)
}

/** Returns true when the request was a rentals page or a rentals API call. */
export async function handle(req, res, ip) {
  const route = req.url.split('?')[0]
  try {
    if (route.startsWith('/api/rentals/')) { await api(req, res, route, ip); return true }
    if (route === '/rentals' || route.startsWith('/rentals/')) {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { allow: 'GET, HEAD' }); res.end(); return true }
      await page(req, res, route); return true
    }
    return false
  } catch (e) {
    console.error('rentals error', route, e.status || '', e.message)
    if (route.startsWith('/api/')) json(res, e.status === 413 || e.status === 400 ? e.status : 500, { error: { code: e.status === 413 ? 'too_large' : e.status === 400 ? 'bad_request' : 'server_error' } })
    else sendHtml(res, 500, notFoundHtml(), req.method)
    return true
  }
}
export const health = () => crm.status()
