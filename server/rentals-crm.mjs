// The only module that calls the ODP CRM's rentals API (handoff doc v1.1). The website never prices, books or stores product data:
// it reads the CRM, caches catalogue reads briefly, keeps a last good copy for outages, and forwards visitor actions.
// Env: ODP_CRM_API_URL (unset = development mock), ODP_CRM_API_KEY, ODP_CRM_REVALIDATE_SECRET, LEADS_DIR (last good copy on the volume).
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import * as mock from './rentals-mock.mjs'

const BASE = String(process.env.ODP_CRM_API_URL || '').replace(/\/+$/, '')
const KEY = process.env.ODP_CRM_API_KEY || ''
// the mock is development-only: on Railway (production) without ODP_CRM_API_URL, rentals report "unavailable" instead of showing mock data
const MOCK_OK = !process.env.RAILWAY_ENVIRONMENT || process.env.RENTALS_ALLOW_MOCK === '1'
export const usingMock = () => !BASE && MOCK_OK
const TTL = { catalogue: 60000, availability: 30000 }
export const TIMEOUT = { read: 3000, write: 5000, booking: 10000 }
const LAST_GOOD_MAX = 24 * 3600000
const cache = new Map() // path -> { at, status, body }
let lastGood = null // { products: {at, body}, items: { slug: {at, body} } }
let health = { ok: null, at: null, error: null }

const lgFile = () => process.env.RENTALS_LAST_GOOD_FILE || (process.env.LEADS_DIR ? path.join(process.env.LEADS_DIR, 'rentals-last-good.json') : '')
function loadLastGood() {
  if (lastGood) return lastGood
  lastGood = { products: null, items: {} }
  const f = lgFile(); if (!f) return lastGood
  try { lastGood = { products: null, items: {}, ...JSON.parse(fs.readFileSync(f, 'utf8')) } } catch (e) { if (e.code !== 'ENOENT') console.error('rentals last-good read failed', e.message) }
  return lastGood
}
let saveTimer = null
function saveLastGood() {
  const f = lgFile(); if (!f || saveTimer) return
  saveTimer = setTimeout(() => { saveTimer = null; try { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(lastGood)); fs.renameSync(f + '.tmp', f) } catch (e) { console.error('rentals last-good write failed', e.message) } }, 500)
}
function remember(p, body) {
  const lg = loadLastGood()
  if (p === '/rentals/products') lg.products = { at: Date.now(), body }
  else { const m = /^\/rentals\/products\/([a-z0-9-]+)$/.exec(p); if (m) lg.items[m[1]] = { at: Date.now(), body } }
  saveLastGood()
}
function fromLastGood(p) {
  const lg = loadLastGood()
  const hit = p === '/rentals/products' ? lg.products : lg.items[(/^\/rentals\/products\/([a-z0-9-]+)$/.exec(p) || [])[1]]
  return hit && Date.now() - hit.at < LAST_GOOD_MAX ? hit : null
}

async function raw(method, p, body, { timeout, idem, forwardedFor, rawBody, contentType } = {}) {
  if (!BASE) {
    if (!MOCK_OK) throw new Error('ODP_CRM_API_URL not set')
    const headers = idem ? { 'Idempotency-Key': idem } : {}
    if (forwardedFor) headers['X-Forwarded-For'] = forwardedFor.ip, headers['X-ODP-User-Agent'] = forwardedFor.ua
    const r = await mock.call(method, p, rawBody ? { _raw: rawBody, _type: contentType } : body ? JSON.parse(JSON.stringify(body)) : undefined, headers)
    return r
  }
  const headers = { authorization: 'Bearer ' + KEY, accept: 'application/json' }
  if (rawBody) headers['content-type'] = contentType
  else if (body) headers['content-type'] = 'application/json'
  if (idem) headers['idempotency-key'] = idem
  if (forwardedFor) headers['x-forwarded-for'] = forwardedFor.ip, headers['x-odp-user-agent'] = forwardedFor.ua
  const res = await fetch(BASE + p, { method, headers, body: rawBody || (body ? JSON.stringify(body) : undefined), signal: AbortSignal.timeout(timeout) })
  let data = null; try { data = await res.json() } catch {}
  if (res.status === 401) console.error('rentals CRM rejected the API key (401)')
  return { status: res.status, body: data, retryAfter: res.headers.get('retry-after') }
}

/** Catalogue and product reads: 60 s cache (30 s for availability), one retry after 1 s on a CRM error,
 *  last good copy (max 24 h) for the catalogue and product pages when the CRM is slow or down. */
export async function read(p, { kind = 'catalogue' } = {}) {
  if (kind === 'live') { // booking status: never cached, never from the last good copy, the CRM's own status passed through
    try { const r = await raw('GET', p, null, { timeout: TIMEOUT.read }); return r.status >= 500 ? { status: 503, body: null } : r } catch { return { status: 503, body: null } }
  }
  const ttl = kind === 'availability' ? TTL.availability : TTL.catalogue
  const c = cache.get(p)
  if (c && Date.now() - c.at < ttl) return { ...c, fresh: true }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await raw('GET', p, null, { timeout: TIMEOUT.read })
      if (r.status >= 500 && attempt === 0) { await new Promise((s) => setTimeout(s, 1000)); continue }
      if (r.status >= 200 && r.status < 300) r.status = 200
      if (r.status === 200) { cache.set(p, { at: Date.now(), status: 200, body: r.body }); if (kind === 'catalogue') remember(p, r.body); health = { ok: true, at: new Date().toISOString(), error: null } }
      if (r.status === 200 || r.status === 404) return { status: r.status, body: r.body, fresh: true }
      throw Object.assign(new Error('CRM ' + r.status), { status: r.status })
    } catch (e) {
      if (attempt === 0 && !/timeout|abort/i.test(String(e.name + e.message)) && !(e.status >= 400 && e.status < 500)) { await new Promise((s) => setTimeout(s, 1000)); continue }
      health = { ok: false, at: new Date().toISOString(), error: String(e.message).slice(0, 160) }
      const lg = kind === 'catalogue' ? fromLastGood(p) : null
      if (lg) return { status: 200, body: lg.body, fresh: false, stale: true, at: lg.at }
      return { status: 503, body: null, fresh: false, unavailable: true }
    }
  }
  return { status: 503, body: null, unavailable: true }
}

/** Creates (quote, request): never cached; 5 s timeout; a CRM error is retried once with the same Idempotency-Key. */
export async function write(p, body, { idem, forwardedFor, timeout = TIMEOUT.write } = {}) {
  const key = idem || crypto.randomUUID()
  let last = null
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await raw('POST', p, body, { timeout, idem: key, forwardedFor })
      if (r.status >= 500 && attempt === 0) { last = r; await new Promise((s) => setTimeout(s, 1000)); continue }
      return r
    } catch (e) {
      last = { status: 503, body: null, error: e }
      if (attempt === 0 && !/timeout|abort/i.test(String(e.name + e.message))) { await new Promise((s) => setTimeout(s, 1000)); continue }
      return last
    }
  }
  return last
}

/** Releases a hold early (visitor backs out). Best effort: never retried. */
export async function del(p) { try { return await raw('DELETE', p, null, { timeout: TIMEOUT.write }) } catch { return { status: 503, body: null } } }
/** Certificate upload: the visitor's multipart body passed through unchanged, never stored on the website. */
export async function upload(p, rawBody, contentType, { forwardedFor } = {}) { try { return await raw('POST', p, null, { timeout: TIMEOUT.booking, rawBody, contentType, forwardedFor }) } catch { return { status: 503, body: null } } }
export function clearCache() { cache.clear() }
export const status = () => ({ mode: BASE ? 'crm' : MOCK_OK ? 'mock' : 'not_configured', ...health, lastGoodAt: loadLastGood().products?.at ? new Date(loadLastGood().products.at).toISOString() : null })

/** Signed cache refresh from the CRM: X-ODP-Timestamp (Unix seconds) and X-ODP-Signature = HMAC-SHA256(timestamp + "." + body). */
export function verifyRevalidate(headers, rawBody, now = Date.now()) {
  const secret = process.env.ODP_CRM_REVALIDATE_SECRET || ''
  if (!secret) return false
  const ts = String(headers['x-odp-timestamp'] || ''), sig = String(headers['x-odp-signature'] || '').replace(/^sha256=/, '')
  if (!/^\d{9,11}$/.test(ts) || Math.abs(now / 1000 - Number(ts)) > 300) return false
  const want = crypto.createHmac('sha256', secret).update(ts + '.' + rawBody).digest('hex')
  try { return sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want)) } catch { return false }
}
export const _reset = () => { cache.clear(); lastGood = null }
