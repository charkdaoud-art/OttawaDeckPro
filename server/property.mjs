// Property Insights API (/api/property/*). Homeowner-initiated lookups of recorded City of Ottawa building permits.
// The permit database (server/data/property-insights.json.gz, built by tools/property-insights/ingest.py) stays on the server:
// it is never served as a file, never listed, and each lookup returns one property only, after an exact address match.
//
// Env (all optional; safe defaults):
//   PI_DB                 path to the database (default: next to this file, data/property-insights.json.gz)
//   PI_REPORT_EMAIL       off (default) | outbox (write report emails to PI_OUTBOX, for local review) | live (send through Brevo)
//   PI_OUTBOX             folder for outbox mode (default ./.pi-outbox)
//   PI_BREVO_LIST_ID      Brevo list for homeowners who opt in to marketing (express consent; only used in live mode)
//   PI_IMPLIED_LIST_ID    Brevo list for every report request (CASL 6-month implied consent); cleaned daily
//   PI_FROM_EMAIL, PI_FROM_NAME, PI_REPLY_TO   report sender (default hello@ottawadeckpro.ca, Ottawa Deck Pro)
//   PI_NOTIFY_EMAIL       internal lead alert recipients, comma-separated (no alert when unset)
//   PI_GOOGLE_MAPS_KEY    Google Maps browser key for address autocomplete (Places API New; optional, see assets/pi-places.js)
//   PI_ARCGIS_KEY         ArcGIS Location Platform key for the PDF cover aerial view (optional; see map.mjs)
//   PI_SECRET             signing secret for lookup tokens (default: derived from BREVO_API_KEY or random per process)
// Nothing here touches the estimate form, Jobber, GA4, Google Ads or attribution.
import fs from 'node:fs'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import path from 'node:path'

const HERE = path.dirname(new URL(import.meta.url).pathname)
const SITE = 'https://www.ottawadeckpro.ca'
const PHONE = '613-639-1744'
const MODE = ['off', 'outbox', 'live'].includes(process.env.PI_REPORT_EMAIL) ? process.env.PI_REPORT_EMAIL : 'off'
const OUTBOX = process.env.PI_OUTBOX || path.resolve('.pi-outbox')
const LIST_ID = Number(process.env.PI_BREVO_LIST_ID || 0)
// CASL implied consent (an inquiry: 6 months). Every report request joins this list unless blocklisted; the daily cleanup removes
// people after 6 months unless they gave express consent (on LIST_ID). Never removes anyone from LIST_ID.
const IMPLIED_LIST = Number(process.env.PI_IMPLIED_LIST_ID || 0)
const BREVO = process.env.BREVO_BASE || 'https://api.brevo.com/v3'
// report email sender (Railway: PI_FROM_EMAIL, PI_FROM_NAME, PI_REPLY_TO). The address must be a verified Brevo sender.
export const FROM_EMAIL = process.env.PI_FROM_EMAIL || 'hello@ottawadeckpro.ca'
export const FROM_NAME = process.env.PI_FROM_NAME || 'Ottawa Deck Pro'
export const REPLY_TO = process.env.PI_REPLY_TO || 'hello@ottawadeckpro.ca'
const CONSENT_VERSION = 'pi-consent-2026-12-06-v2'
const OPTIN_VERSION = 'pi-optin-link-2026-12-06'
export const CONSENT_TEXT = 'Yes, keep sending me deck planning tips, project ideas and offers after the first 6 months too. I can unsubscribe at any time.'

function readKey(raw) {
  raw = String(raw || '').trim()
  if (!raw || raw.startsWith('xkeysib-')) return raw
  try { const j = JSON.parse(Buffer.from(raw, 'base64').toString('utf8')); if (j && j.api_key) return String(j.api_key) } catch {}
  return raw
}
const KEY = readKey(process.env.BREVO_API_KEY)
const SECRET = crypto.createHash('sha256').update('odp-property-insights:' + (process.env.PI_SECRET || KEY || crypto.randomBytes(32).toString('hex'))).digest()
const UNSUB_SECRET = crypto.createHash('sha256').update('odp-unsub:' + KEY).digest() // same scheme as api.mjs, so /api/unsubscribe accepts it

// ---------- database ----------
let DB = null, DB_ERR = null
function db() {
  if (DB || DB_ERR) return DB
  const cands = [process.env.PI_DB, path.join(HERE, 'data/property-insights.json.gz'), path.join(HERE, 'property-insights.json.gz')].filter(Boolean)
  for (const f of cands) {
    try { DB = JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8')); DB.file = path.basename(f); DB.areas = areaStats(DB); compact(DB); console.log('property insights db', DB.count, 'properties'); return DB } catch (e) { DB_ERR = e.message }
  }
  console.error('property insights db not loaded:', DB_ERR)
  return null
}
// Memory: keep each property as a compact JSON string and parse it only when looked up.
function compact(d) { const m = new Map(); for (const k in d.props) m.set(k, JSON.stringify(d.props[k])); d.count = m.size; d.props = null; d.store = m; d.frIdx = frIndex(m) }
// French street names: the City files them inverted ("CREVASSE CHEMIN DE LANE" for "Chemin de la Crevasse"), while Google and
// homeowners write "Chemin de la Crevasse". Fallback index on the civic number plus the street's name words (street-type words,
// articles and directions removed). Only streets with French words are indexed, and a match must be unique.
const FR_STOP = new Set('RUE CHEMIN CH AV AVENUE BOUL BOULEVARD BD PROM PROMENADE PL PLACE CROIS CROISSANT COUR CERCLE VOIE PRIVE ALLEE IMPASSE MONTEE SENTIER TERRASSE CARRE COTE RANG DE DU DES LA LE LES L D AU AUX LANE ST STREET AVE RD ROAD CRT COURT DR DRIVE WAY PRIV PRIVATE CRES CRESCENT CIR CIRCLE TERR TERRACE GDNS GARDENS GATE E W N S EST OUEST NORD SUD'.split(' '))
const FR_MARK = new Set('RUE CHEMIN CH AV BOUL PROM CROIS CROISSANT COUR CERCLE VOIE PRIVE ALLEE IMPASSE MONTEE SENTIER COTE DE DU DES LA LE LES L D'.split(' '))
const frWords = (st) => String(st).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter(Boolean)
const frSig = (st) => { const w = frWords(st); return w.some((x) => FR_MARK.has(x)) ? w.filter((x) => !FR_STOP.has(x)).sort().join(' ') : '' }
function frIndex(m) { const idx = new Map(); for (const k of m.keys()) { const [num, , st] = k.split('|'); const sig = frSig(st); if (sig.length >= 3) { const kk = num + '|' + sig; idx.set(kk, [...(idx.get(kk) || []), k]) } } return idx }
const getProp = (d, k) => { const s = d.store.get(k); return s ? JSON.parse(s) : null }
// ---------- neighbourhood insights: broad-area aggregates only ----------
// Areas are former municipalities (Ottawa) or Gatineau sectors / Cantley. An area is shown only with at least
// AREA_MIN_PROPS properties and AREA_MIN_DECKS deck permits; a year is shown only with at least YEAR_MIN permits.
const AREA_MIN_PROPS = 1000, AREA_MIN_DECKS = 30, YEAR_MIN = 5
const areaOf = (p) => p.m || (p.r === 'QC' ? 'Gatineau' : 'Ottawa')
function areaStats(d) {
  const A = {}
  const GROUP = { deck: 'Decks', pool: 'Pools and hot tubs', hot_tub: 'Pools and hot tubs', pool_house: 'Pools and hot tubs', addition: 'Additions', secondary_unit: 'Secondary units', basement: 'Basement renovations', garage: 'Garages', accessory: 'Sheds and accessory buildings', porch: 'Porches', balcony: 'Balconies', sunroom: 'Sunrooms', interior: 'Interior renovations', exterior: 'Exterior renovations', new_home: 'New homes' }
  for (const p of Object.values(d.props)) {
    const k = areaOf(p), a = A[k] || (A[k] = { name: k, properties: 0, deck: 0, pool: 0, addition: 0, deckByYear: {}, poolByYear: {}, cats: {} })
    a.properties++
    for (const e of p.e) {
      const y = (e[0] || '').slice(0, 4), cats = [e[1], ...e[2]]
      if (cats.includes('deck')) { a.deck++; if (y) a.deckByYear[y] = (a.deckByYear[y] || 0) + 1 }
      if (cats.some((c) => c === 'pool' || c === 'hot_tub')) { a.pool++; if (y) a.poolByYear[y] = (a.poolByYear[y] || 0) + 1 }
      if (cats.includes('addition')) a.addition++
      const g = GROUP[e[1]]; if (g) a.cats[g] = (a.cats[g] || 0) + 1
    }
  }
  const out = {}
  for (const [k, a] of Object.entries(A)) {
    if (a.properties < AREA_MIN_PROPS || a.deck < AREA_MIN_DECKS) continue
    const trim = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v >= YEAR_MIN).sort())
    out[k] = { name: k, properties: a.properties, deckPermits: a.deck, poolPermits: a.pool, additionPermits: a.addition, deckByYear: trim(a.deckByYear), poolByYear: trim(a.poolByYear),
      top: Object.entries(a.cats).filter(([g]) => g !== 'New homes').sort((x, y) => y[1] - x[1]).slice(0, 5).map(([label, count]) => ({ label, count })) }
  }
  return out
}

// health: whether the signing secret is real (never the value). 'unresolved' = a ${{...}} template stored as text.
const secretState = () => { const v = process.env.PI_SECRET || ''; return !v ? (KEY ? 'fallback (derived from BREVO_API_KEY)' : 'random per restart') : /\$\{\{/.test(v) ? 'unresolved template' : v.length < 32 ? 'too short' : 'set' }
export const status = () => { const d = db(); return d ? { loaded: true, properties: d.count, generated: d.generated, coverage: d.coverage, reportEmail: MODE, list: !!LIST_ID, impliedList: !!IMPLIED_LIST, impliedCleanup: cleanupState, secret: secretState(), notify: notifyList().length, sender: FROM_EMAIL } : { loaded: false, error: DB_ERR, reportEmail: MODE } }

// ---------- address normalisation (mirrors tools/property-insights/ingest.py) ----------
const SUFFIX = { STREET: 'ST', ST: 'ST', AVENUE: 'AVE', AVE: 'AVE', AV: 'AVE', DRIVE: 'DR', DR: 'DR', ROAD: 'RD', RD: 'RD', CRESCENT: 'CRES', CRES: 'CRES', CR: 'CRES', CRESC: 'CRES', WAY: 'WAY', PRIVATE: 'PRIV', PRIV: 'PRIV', PVT: 'PRIV', CIRCLE: 'CIR', CIR: 'CIR', CIRC: 'CIR', CIRCUIT: 'CIR', COURT: 'CRT', CRT: 'CRT', CT: 'CRT', PLACE: 'PL', PL: 'PL', LANE: 'LANE', LN: 'LANE', LA: 'LANE', TERRACE: 'TERR', TERR: 'TERR', TER: 'TERR', RIDGE: 'RIDGE', RDG: 'RIDGE', WALK: 'WALK', BOULEVARD: 'BLVD', BLVD: 'BLVD', BOUL: 'BLVD', HEIGHTS: 'HTS', HTS: 'HTS', HGTS: 'HTS', GROVE: 'GROVE', GR: 'GROVE', GRV: 'GROVE', ROW: 'ROW', MEWS: 'MEWS', DRIVEWAY: 'DRWY', DRWY: 'DRWY', PROMENADE: 'PROM', PROM: 'PROM', TRAIL: 'TRAIL', TRL: 'TRAIL', TR: 'TRAIL', GATE: 'GATE', GT: 'GATE', BAY: 'BAY', PARKWAY: 'PKY', PKY: 'PKY', PKWY: 'PKY', GARDENS: 'GDNS', GARDEN: 'GDNS', GDN: 'GDNS', GDNS: 'GDNS', SQUARE: 'SQ', SQ: 'SQ', PARK: 'PK', PK: 'PK', LOOP: 'LOOP', CANYON: 'CANYON', KEY: 'KEY', LINE: 'LINE', SIDEROAD: 'SDRD', SDRD: 'SDRD', HIGHWAY: 'HWY', HWY: 'HWY', CONCESSION: 'CONC', CONC: 'CONC', COMMON: 'CMN', CMN: 'CMN', CLOSE: 'CLOSE', GREEN: 'GRN', GRN: 'GRN', GLEN: 'GLEN', VIEW: 'VIEW', VISTA: 'VISTA', HOLLOW: 'HOLLOW', LANDING: 'LANDNG', LANDNG: 'LANDNG', POINT: 'PT', PT: 'PT', HILL: 'HILL', HEATH: 'HEATH', CROSSING: 'CROSS', CROSS: 'CROSS', RUN: 'RUN', PATH: 'PATH', END: 'END', MANOR: 'MANOR', WOOD: 'WOOD' }
const DIRS = { N: 'N', NORTH: 'N', S: 'S', SOUTH: 'S', E: 'E', EAST: 'E', W: 'W', WEST: 'W' }

const FR_PREFIX = { RUE: 'RUE', CHEMIN: 'CH', CH: 'CH', AVENUE: 'AV', AV: 'AV', BOULEVARD: 'BOUL', BOUL: 'BOUL', BD: 'BOUL', PROMENADE: 'PROM', PROM: 'PROM', PLACE: 'PL', CROISSANT: 'CROIS', CROIS: 'CROIS', COURS: 'COURS', COUR: 'COUR', VOIE: 'VOIE', PRIVE: 'PRIVE', IMPASSE: 'IMP', IMP: 'IMP', MONTEE: 'MONTEE', ALLEE: 'ALLEE', RANG: 'RANG', ROUTE: 'RTE', RTE: 'RTE', CARRE: 'CARRE', TERRASSE: 'TSSE', SENTIER: 'SENT', PASSAGE: 'PASS', COTE: 'COTE', QUAI: 'QUAI' }
const FR_DIRS = { EST: 'E', OUEST: 'O', NORD: 'N', SUD: 'S', E: 'E', O: 'O', N: 'N', S: 'S' }
const ARTICLES = /^(?:DE LA |DE L'|DE L |DES |DU |DE |D'|D |LA |LE |LES |L'|L )/
export const deaccent = (t) => String(t || '').normalize('NFKD').replace(/[̀-ͯ]/g, '')
const saint = (c) => c.replace(/^SAINT /, 'ST ').replace(/^SAINTE /, 'STE ')

/** Mirrors norm_street() in tools/property-insights/ingest.py exactly (English suffix style and French prefix style). */
export function normStreet(road) {
  let r = deaccent(road).toUpperCase().replace(/’/g, "'").replace(/\b(EST\/EAST|OUEST\/WEST|NORD\/NORTH|SUD\/SOUTH|EAST\/EST|WEST\/OUEST|NORTH\/NORD|SOUTH\/SUD)\b/g, (m) => ({ EST: 'E', EAST: 'E', OUEST: 'W', WEST: 'W', NORD: 'N', NORTH: 'N', SUD: 'S', SOUTH: 'S' })[m.split('/')[1]]).replace(/[.,]/g, ' ').replace(/-/g, ' ').replace(/[^A-Z0-9' /]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!r) return { full: '', core: '', suffix: '', dir: '' }
  const w = r.split(' ')
  if (w.length > 1 && FR_PREFIX[w[0]] && !SUFFIX[w[w.length - 1]]) {
    const prefix = FR_PREFIX[w[0]], rest = w.slice(1)
    let dir = ''
    if (rest.length > 1 && FR_DIRS[rest[rest.length - 1]]) dir = FR_DIRS[rest.pop()]
    let core = rest.join(' ')
    for (;;) { const c2 = core.replace(ARTICLES, ''); if (c2 === core || !c2) break; core = c2 }
    core = saint(core.replace(/'/g, ' ').trim())
    return { full: [prefix, core, dir].filter(Boolean).join(' '), core, suffix: prefix, dir, fr: true }
  }
  let dir = '', suffix = ''
  if (w.length > 2 && DIRS[w[w.length - 1]]) dir = DIRS[w.pop()]
  if (w.length > 1 && SUFFIX[w[w.length - 1]]) suffix = SUFFIX[w.pop()]
  let core = w.join(' ').replace(/'/g, ' ').replace(/\s+/g, ' ').trim()
  core = saint(core.replace(/^MOUNT /, 'MT '))
  return { full: [core, suffix, dir].filter(Boolean).join(' '), core, suffix, dir }
}
export const normPostal = (p) => { const s = String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(s) ? s.slice(0, 3) + ' ' + s.slice(3) : '' }

/** "Unit 5, 39 Main Street West, Ottawa ON K2S 1P1" | "5-39 Main St" | "39 Main St #5" -> { num:'39', unit:'5', street:{...}, postal:'K2S 1P1' } */
const ON_CITIES = 'OTTAWA|KANATA|NEPEAN|ORLEANS|STITTSVILLE|BARRHAVEN|MANOTICK|GLOUCESTER|CUMBERLAND|RICHMOND|CARP|GREELY|OSGOODE|METCALFE|NAVAN|NORTH GOWER|DUNROBIN|CONSTANCE BAY|VANIER|ROCKCLIFFE|RIVERSIDE SOUTH|FINDLAY CREEK|WESTBORO'
const QC_CITIES = 'GATINEAU|AYLMER|HULL|BUCKINGHAM|MASSON ANGERS|MASSON|ANGERS|CANTLEY'
export function parseAddress(input, unitField = '', postalField = '') {
  const raw = deaccent(input).toUpperCase().replace(/\s+/g, ' ').trim().slice(0, 160)
  let postal = normPostal(postalField)
  let s = raw
  const pm = /\b([A-Z]\d[A-Z])\s?(\d[A-Z]\d)\b/.exec(s)
  if (pm) { postal = postal || pm[1] + ' ' + pm[2]; s = s.replace(pm[0], ' ') }
  s = s.replace(/,?\s*\b(ON|ONT|ONTARIO|QC|QUE|QUEBEC|CANADA)\b\.?\s*$/g, ' ').replace(/\s+/g, ' ').trim()
  let city = ''
  const cm = new RegExp(`(?:,|\\s)\\s*(${ON_CITIES}|${QC_CITIES})\\s*(?:,.*)?$`).exec(s)
  const withCity = cm ? s.slice(0, cm.index) : null
  if (cm) city = cm[1].replace('MASSON ANGERS', 'ANGERS').replace('MASSON', 'ANGERS')
  const attempt = (str) => {
    let t = str.replace(/,/g, ' ').replace(/\s+/g, ' ').trim()
    let unit = String(unitField || '').toUpperCase().replace(/^(UNIT|APT|SUITE|#)\s*/, '').replace(/[^A-Z0-9]/g, '').slice(0, 8)
    const um = /\s(?:UNIT|APT|APARTMENT|SUITE|#)\s*([A-Z0-9]{1,6})\b/.exec(' ' + t)
    if (um) { unit = unit || um[1]; t = (' ' + t).replace(um[0], ' ').trim() }
    let m = /^([A-Z0-9]{1,6})\s*-\s*(\d+)\s*([A-Z])?\s+(.+)$/.exec(t), num = ''
    if (m) { unit = unit || m[1]; num = m[2] + (m[3] || ''); t = m[4] }
    else { m = /^(\d+)\s*([A-Z](?=\s))?\s*(.+)$/.exec(t); if (!m) return null; num = m[1] + (m[2] || ''); t = m[3] }
    num = num.replace(/^0+(?=\d)/, '')
    const street = normStreet(t)
    if (!street.core || street.core.length < 2 || !/[A-Z]/.test(street.core)) return null
    return { num, unit, street, postal, rawStreet: t }
  }
  const pc = withCity !== null ? attempt(withCity) : null
  if (pc) { pc.city = city; return pc }
  const p = attempt(s)
  if (p) p.city = ''
  return p
}

const QC_AREA = new Set(['GATINEAU', 'AYLMER', 'HULL', 'BUCKINGHAM', 'ANGERS', 'CANTLEY'])
/** Exact match first, then a street-type tolerant match that must be unambiguous. Never lists other addresses.
 *  Ottawa keys: number|unit|street. Quebec keys: number|unit|street|AREA (Gatineau sector or Cantley). */
export function findProperty(parsed) {
  const d = db()
  if (!d || !parsed) return { match: 'none' }
  const { num, unit, street, postal, city } = parsed
  // Ottawa-only launch: a Quebec city or J postal code is outside the area we cover (the Quebec data is not loaded)
  if (QC_AREA.has(city) || /^J/.test(postal || '')) return { match: 'outside' }
  const fsaOk = (p) => !postal || !p.p.length || p.p.some((x) => x.slice(0, 3) === postal.slice(0, 3))
  const parts = (k) => k.split('|')
  const cityOk = (k) => { const area = parts(k)[3]; if (!city) return true; if (QC_AREA.has(city)) return area ? (city === 'GATINEAU' || area === city) : false; return !area }
  const exactKey = `${num}|${unit}|${street.full}`
  { const ep = getProp(d, exactKey); if (ep && fsaOk(ep) && cityOk(exactKey)) return { match: 'exact', key: exactKey, prop: ep } }
  let keys = (d.alt[`${num}|${street.core}`] || []).filter((k) => { const q = getProp(d, k); return q && fsaOk(q) && cityOk(k) })
  if (street.suffix) keys = keys.filter((k) => normStreet(parts(k)[2]).suffix === street.suffix)
  if (street.dir) keys = keys.filter((k) => normStreet(parts(k)[2]).dir === street.dir)
  const sameUnit = keys.filter((k) => parts(k)[1] === unit)
  const places = [...new Set(sameUnit.map((k) => parts(k)[2] + '|' + (parts(k)[3] || '')))]
  if (places.length === 1) return { match: street.suffix ? 'exact' : 'close', key: sameUnit[0], prop: getProp(d, sameUnit[0]) }
  if (places.length > 1) return { match: 'ambiguous', needsCity: new Set(sameUnit.map((k) => parts(k)[2])).size === 1 }
  if (!unit && keys.some((k) => parts(k)[1])) return { match: 'needs_unit' }
  if (unit) { // records filed under the building address, not the unit
    const base = keys.filter((k) => parts(k)[1] === '')
    const bs = [...new Set(base.map((k) => parts(k)[2] + '|' + (parts(k)[3] || '')))]
    if (bs.length === 1) return { match: 'building', key: base[0], prop: getProp(d, base[0]) }
  }
  const sig = frSig(parsed.rawStreet || street.full)
  if (sig.length >= 3 && d.frIdx) {
    const fk = (d.frIdx.get(`${num}|${sig}`) || []).filter((k) => parts(k)[1] === unit && fsaOk(getProp(d, k)) && cityOk(k))
    if (new Set(fk.map((k) => parts(k)[2])).size === 1) return { match: 'close', key: fk[0], prop: getProp(d, fk[0]) }
  }
  return { match: 'none' }
}

// ---------- insights ----------
const DECKISH = new Set(['deck'])
const OUTDOOR = new Set(['deck', 'balcony', 'porch', 'sunroom', 'pergola', 'gazebo', 'cabana', 'outdoor_kitchen', 'covered_structure', 'accessory', 'greenhouse'])
const POOL = new Set(['pool', 'hot_tub', 'pool_house'])
const ACTION_LABEL = { new: 'New construction', replacement: 'Replacement', alteration: 'Alteration', extension: 'Extension', repair: 'Repair', removed: 'Removal', demolition: 'Demolition' }

export function shapeEvents(prop) {
  const d = db()
  return prop.e.map(([date, primary, also, action, summary, conf, superseded, srcYear, partial, det]) => ({
    date, year: date ? Number(date.slice(0, 4)) : null, category: primary, label: d.categories[primary]?.label || 'Residential improvement', group: d.categories[primary]?.group || 'home',
    also: also.map((c) => d.categories[c]?.label || c), alsoIds: also, action, actionLabel: ACTION_LABEL[action] || 'Permit', summary,
    confidence: conf === 2 ? 'high' : conf === 1 ? 'medium' : 'low', superseded: !!superseded, partialSource: !!partial,
    details: det && Object.keys(det).length ? { areaSqFt: det.a || null, level: det.lv || null, covered: !!det.cov, yard: det.yd || null } : null,
  })).sort((a, b) => (a.date || '0000').localeCompare(b.date || '0000'))
}

export function deckInsight(events, now = new Date()) {
  const thisYear = now.getFullYear()
  const all = events.filter((e) => e.category === 'deck' || e.alsoIds.includes('deck'))
  if (!all.length) return { found: false }
  // a later demolition of the house (or of the deck) means an earlier deck record no longer describes what is there
  const decks = all.filter((e) => !e.superseded && e.year)
  const undated = all.filter((e) => !e.year).length
  if (!decks.length) return { found: false, supersededOnly: !undated, undatedOnly: !!undated, count: all.length }
  const last = decks[decks.length - 1]
  const removed = last.action === 'removed' || last.action === 'demolition'
  const years = thisYear - last.year
  const band = years >= 20 ? 'older' : years >= 12 ? 'mature' : years >= 6 ? 'established' : 'recent'
  return {
    found: true, removed, count: decks.length, latestYear: last.year, latestDate: last.date, yearsSince: years, band, latestAction: last.action,
    latestActionLabel: last.actionLabel, firstYear: decks[0].year, multiple: decks.length > 1, details: last.details || null,
    kinds: decks.map((e) => ({ year: e.year, action: e.actionLabel, summary: e.summary })),
  }
}

export function ideasFor(events, deck) {
  const cats = new Set(events.flatMap((e) => (e.superseded ? [] : [e.category, ...e.alsoIds])))
  const out = []
  const newest = events.reduce((m, e) => Math.max(m, e.year || 0), 0)
  if (deck.found && deck.removed) out.push({ id: 'new', title: 'Plan your next deck', text: 'The most recent deck record at this address is a removal. If you are planning a new deck, start with a size and material for a preliminary price.' })
  else if (deck.found && deck.yearsSince >= 10) out.push({ id: 'assess', title: 'A condition check for your deck', text: 'Your recorded deck permit is ' + deck.yearsSince + ' years old. A walk-around of the boards, railings, stairs and footings tells you whether maintenance, resurfacing or a full replacement makes the most sense.' })
  else if (deck.found) out.push({ id: 'upgrade', title: 'Upgrades for a newer deck', text: 'Lighting, privacy screens and railing upgrades can refresh a newer deck without rebuilding it.' })
  if ([...cats].some((c) => POOL.has(c))) out.push({ id: 'pool', title: 'Poolside living', text: 'A pool permit is on record. Composite poolside decking, privacy screens and a shaded lounge area can turn the pool into the centre of the backyard.' })
  if (cats.has('addition') || cats.has('sunroom')) out.push({ id: 'connect', title: 'Connect inside and outside', text: 'An addition or sunroom is on record. A deck or landing at the same level can link the new space to the yard.' })
  if (['covered_structure', 'pergola', 'gazebo', 'porch', 'cabana'].some((c) => cats.has(c))) out.push({ id: 'covered', title: 'Make the covered space work harder', text: 'A covered outdoor structure is on record. Lighting, railing upgrades and finished flooring can extend how often you use it.' })
  if (cats.has('new_home') && newest >= new Date().getFullYear() - 6 && !deck.found) out.push({ id: 'newbuild', title: 'A custom deck for a newer home', text: 'A newer home on record with no deck permit found. Many new homes start with a basic step or landing: a custom deck can be designed around how you want to use the yard.' })
  if (!deck.found && !out.some((o) => o.id === 'newbuild')) out.push({ id: 'new', title: 'Plan a new deck', text: 'No deck permit was found in the records we have. If you are planning a deck, start with a size and material and see a preliminary price below.' })
  out.push({ id: 'lighting', title: 'Light it for evenings', text: 'Low-voltage plug-in step and post lighting makes stairs safer at night and adds hours to the deck season.' })
  return out.slice(0, 4)
}

function publicResult(found, parsed) {
  const d = db()
  const events = shapeEvents(found.prop)
  const deck = deckInsight(events)
  return {
    match: found.match, address: found.prop.a + (found.match === 'building' && parsed.unit ? ` (building address; unit ${parsed.unit} not listed separately)` : ''),
    municipality: found.prop.m, buildingType: found.prop.t,
    region: found.prop.r || 'ON', events: events.map(({ alsoIds, ...e }) => e), deck, ideas: ideasFor(events, deck), coverage: d.coverage[found.prop.r || 'ON'], area: d.areas?.[areaOf(found.prop)] || null,
  }
}

// teaser shown before the email step: how many records and which general kinds, nothing else (no years, no deck age)
const TEASE = [
  ['deck', 'Deck permits', ['deck']], ['porch', 'Porches and balconies', ['porch', 'balcony']], ['pool', 'Pools and hot tubs', ['pool', 'hot_tub', 'pool_house']],
  ['outdoor', 'Outdoor structures', ['sunroom', 'pergola', 'gazebo', 'cabana', 'outdoor_kitchen', 'covered_structure', 'accessory', 'greenhouse', 'garage']],
  ['addition', 'Additions and new living space', ['addition', 'secondary_unit']], ['home', 'Home construction', ['new_home']],
  ['reno', 'Renovations and repairs', ['basement', 'interior', 'exterior', 'structural', 'fireplace', 'fire_repair', 'home', 'other']],
]
function teaserResult(found, ip) {
  const evs = found.prop.e
  const cats = TEASE.map(([id, label, ids]) => ({ id, label, count: evs.filter((e) => ids.includes(e[1]) || e[2].some((c) => ids.includes(c))).length })).filter((c) => c.count)
  return { match: found.match, count: evs.length, categories: cats, region: found.prop.r || 'ON', deckRecord: cats.some((c) => c.id === 'deck'), unlock: makeUnlock(found.key, ip) }
}

// ---------- PDF inputs: homeowner answers only, bounded and cleaned ----------
const PDF_MAX = 3; let pdfBusy = 0
function pdfInputs(b) {
  const num = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : undefined }
  const a = b.assessment && typeof b.assessment === 'object' ? b.assessment : null
  const assessment = a && ['maintenance', 'repairs', 'resurfacing', 'replacement', 'new_build'].includes(a.result) ? { result: a.result, hazard: a.hazard === true, material: ['pt', 'cedar', 'composite', 'pvc'].includes(a.material) ? a.material : null, reasons: Array.isArray(a.reasons) ? a.reasons.slice(0, 8).map((x) => clean(x, 140)) : [] } : null
  const c = b.calc && typeof b.calc === 'object' && b.calc.price ? { price: clean(b.calc.price, 40), selections: clean(b.calc.selections, 200) } : null
  const assume = {}
  if (b.assume && typeof b.assume === 'object') for (const m of ['pt', 'cedar', 'composite', 'pvc']) { const x = b.assume[m]; if (!x || typeof x !== 'object') continue; assume[m] = Object.fromEntries(Object.entries({ stainPerSqFt: Array.isArray(x.stainPerSqFt) ? [num(x.stainPerSqFt[0], 0, 50), num(x.stainPerSqFt[1], 0, 50)] : undefined, prepPerSqFt: num(x.prepPerSqFt, 0, 50), stainEveryYears: Array.isArray(x.stainEveryYears) ? [num(x.stainEveryYears[0], 0, 20), num(x.stainEveryYears[1], 0, 20)] : undefined, cleanPerSqFtYear: num(x.cleanPerSqFtYear, 0, 20), repairsPctYear: num(x.repairsPctYear, 0, 20), lifespan: Array.isArray(x.lifespan) ? [num(x.lifespan[0], 1, 100), num(x.lifespan[1], 1, 100)] : undefined }).filter(([, v]) => v !== undefined)) }
  return { first: clean(b.first, 40).replace(/[^\p{L}\p{M} .'-]/gu, ''), assessment, calc: c, facing: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].includes(b.facing) ? b.facing : null, area: num(b.area, 40, 2000) ?? null, assume, years: b.years === 10 ? 10 : 20, withReplace: b.withReplace !== false }
}

// ---------- abuse protection ----------
const ipHash = (ip) => crypto.createHmac('sha256', SECRET).update(String(ip)).digest('hex').slice(0, 16)
function sign(payload) { return crypto.createHmac('sha256', SECRET).update(payload).digest('base64url').slice(0, 32) }
export function makeToken(ip, now = Date.now()) { const n = crypto.randomBytes(8).toString('hex'); const p = `${now}.${n}.${ipHash(ip)}`; return `${now}.${n}.${sign(p)}` }
export function makeUnlock(key, ip, now = Date.now()) { const k = Buffer.from(key).toString('base64url'); return `${k}.${now}.${sign(`u.${k}.${now}.${ipHash(ip)}`)}` }
export function checkUnlock(u, ip, now = Date.now()) {
  const [k, ts, sig] = String(u || '').split('.')
  if (!k || !ts || !sig || now - Number(ts) > 60 * 60 * 1000 || !(now >= Number(ts))) return null
  const want = sign(`u.${k}.${ts}.${ipHash(ip)}`)
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null
  const key = Buffer.from(k, 'base64url').toString('utf8'); const d = db()
  const pr = d && getProp(d, key); return pr ? { key, prop: pr, match: 'exact' } : null
}
const LINK_EPOCH = process.env.PI_LINK_EPOCH || '1' // change this value to revoke every private report link at once
export function makeReportLink(key, days = 30, now = Date.now()) { const k = Buffer.from(key).toString('base64url'), exp = now + days * 86400000; return `${k}.${exp}.${sign(`r.${LINK_EPOCH}.${k}.${exp}`)}` }
export function checkReportLink(r, now = Date.now()) {
  const [k, exp, sig] = String(r || '').split('.')
  if (!k || !exp || !sig || now > Number(exp)) return null
  const want = sign(`r.${LINK_EPOCH}.${k}.${exp}`)
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null
  const key = Buffer.from(k, 'base64url').toString('utf8'), d = db()
  const pr = d && getProp(d, key); return pr ? { key, prop: pr, match: 'exact', exp: Number(exp) } : null
}
const usedNonces = new Map()
export function checkToken(tok, ip, now = Date.now()) {
  const [ts, n, sig] = String(tok || '').split('.')
  if (!ts || !n || !sig) return 'missing'
  const age = now - Number(ts)
  if (!(age >= 1200)) return 'too fast'
  if (age > 30 * 60 * 1000) return 'expired'
  const want = sign(`${ts}.${n}.${ipHash(ip)}`)
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return 'invalid'
  const uses = (usedNonces.get(n) || 0) + 1
  usedNonces.set(n, uses)
  if (usedNonces.size > 20000) usedNonces.clear()
  return uses > 6 ? 'reused' : '' // one page load allows a few retries (typos), not a crawl
}
const buckets = new Map()
function over(name, ip, max, windowMs) {
  const k = name + ':' + ipHash(ip), now = Date.now()
  const list = (buckets.get(k) || []).filter((t) => now - t < windowMs)
  list.push(now); buckets.set(k, list)
  if (buckets.size > 50000) buckets.clear()
  return list.length > max
}
// ---------- per-email property cap (owner, Dec 8 2026) ----------
// One email can unlock full reports for up to PI_CAP_MAX (default 3) different properties in any rolling 12 months.
// The same property never counts twice. Emails in PI_CAP_ALLOW (comma-separated) have no cap; PI_CAP_MAX=0 turns it off.
// Only keyed fingerprints are kept (HMAC of the normalized email and of the property key): no readable email or address.
// Stored in LEADS_DIR/pi-caps.json (Railway volume) so a deploy does not reset it; without LEADS_DIR it lives in memory.
// Fail open: any storage error allows the request.
export const CAP_YEAR = 365 * 86400000
export function normEmail(e) {
  let [local, domain] = String(e || '').trim().toLowerCase().split('@')
  if (!local || !domain) return String(e || '').trim().toLowerCase()
  local = local.split('+')[0]
  if (domain === 'googlemail.com') domain = 'gmail.com'
  if (domain === 'gmail.com') local = local.replace(/\./g, '')
  return local + '@' + domain
}
const capMax = () => { const n = Number(process.env.PI_CAP_MAX ?? 3); return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 3 }
const capAllow = () => new Set(String(process.env.PI_CAP_ALLOW || '').split(',').map((x) => normEmail(x)).filter(isEmail))
const capFile = () => process.env.PI_CAP_FILE || (process.env.LEADS_DIR ? path.join(process.env.LEADS_DIR, 'pi-caps.json') : '')
const fp = (kind, v) => crypto.createHmac('sha256', SECRET).update(kind + ':' + v).digest('base64url').slice(0, 22)
let capMem = null
function capLoad() {
  if (capMem) return capMem
  capMem = {}
  const f = capFile()
  if (f) { try { capMem = JSON.parse(fs.readFileSync(f, 'utf8')) || {} } catch (e) { if (e.code !== 'ENOENT') console.error('pi cap read failed', e.message) } }
  return capMem
}
function capSave() {
  const f = capFile(); if (!f) return
  try { fs.mkdirSync(path.dirname(f), { recursive: true }); const tmp = f + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(capMem)); fs.renameSync(tmp, f) } catch (e) { console.error('pi cap write failed', e.message) }
}
function capPrune(entry, now) { for (const [k, t] of Object.entries(entry.k || {})) if (now - t > CAP_YEAR) delete entry.k[k] }
/** 'ok' (allowed, now recorded) or 'blocked'. record=false checks without recording. Never throws. */
export function capCheck(email, key, { record = true, now = Date.now() } = {}) {
  try {
    const max = capMax(), ne = normEmail(email)
    if (!max || !key || capAllow().has(ne)) return { ok: true }
    const store = capLoad(), id = fp('e', ne), pk = fp('p', key)
    const entry = store[id] || { k: {} }
    capPrune(entry, now)
    if (entry.k[pk]) { if (record) { entry.k[pk] = now; store[id] = entry; capSave() } return { ok: true } }
    if (Object.keys(entry.k).length >= max) {
      const firstBlock = !entry.a || now - entry.a > CAP_YEAR
      if (firstBlock) { entry.a = now; store[id] = entry; capSave() }
      return { ok: false, firstBlock, count: Object.keys(entry.k).length }
    }
    if (record) { entry.k[pk] = now; store[id] = entry; if (Object.keys(store).length > 200000) { for (const [i, en] of Object.entries(store)) { capPrune(en, now); if (!Object.keys(en.k).length) delete store[i] } } capSave() }
    return { ok: true }
  } catch (e) { console.error('pi cap failed open', e.message); return { ok: true } }
}
export const _capReset = () => { capMem = null }
export const capMessage = () => `You've already pulled reports for ${capMax()} properties. Helping a client or a family member? Send them this link so they can get their own free report: ottawadeckpro.ca/property-insights. Own more properties? Call us at ${PHONE} and we'll help.`
/** One short alert to PI_NOTIFY_EMAIL the first time an email hits the cap. Fire-and-forget. */
export function capAlertContent({ first, email, count, addressLine, now = new Date() }) {
  const when = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', dateStyle: 'long', timeStyle: 'short' }).format(now) + ' (Toronto)'
  const subject = `Possible realtor or investor: ${first} (${email})`.replace(/[\r\n]+/g, ' ').slice(0, 180)
  const rows = [['First name', first], ['Email', email], ['Reports already unlocked', String(count)], ['Tried', tcase(addressLine) || 'Another property'], ['Date', when]]
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f4f2;font-family:Arial,Helvetica,sans-serif;color:#20252A"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e3dfd5;border-radius:10px;padding:22px 24px"><p style="margin:0 0 4px;font-size:12px;letter-spacing:1px;color:#3E7A1F;font-weight:bold">PROPERTY INSIGHTS: REPORT LIMIT REACHED</p><p style="margin:0 0 16px;font-size:18px;font-weight:bold">${esc(first)} has pulled reports for ${count} properties and just tried another</p><table style="width:100%;border-collapse:collapse;font-size:14px">${rows.map(([k, v]) => `<tr><td style="padding:7px 10px 7px 0;border-top:1px solid #eee;color:#6b6f6c;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:7px 0;border-top:1px solid #eee">${esc(v)}</td></tr>`).join('')}</table><p style="margin:16px 0 0;font-size:14px">Probably a realtor or an investor. Worth a call. They were shown the link to send to clients. Reply to this email to reach them. Sent once per person.</p></div></body></html>`
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + '\n\nProbably a realtor or an investor. Worth a call. Sent once per person.'
  return { subject, html, text }
}
function capAlert(args) {
  const to = notifyList(); if (!to.length) return
  setImmediate(async () => {
    try {
      const { subject, html, text } = capAlertContent(args)
      if (MODE === 'outbox') { fs.mkdirSync(OUTBOX, { recursive: true }); const id = 'cap-alert-' + Date.now() + '-' + crypto.randomBytes(3).toString('hex'); fs.writeFileSync(path.join(OUTBOX, id + '.html'), html); fs.writeFileSync(path.join(OUTBOX, id + '.json'), JSON.stringify({ to, replyTo: args.email, subject, tags: ['property-insights-cap-alert'] }, null, 2)); return }
      if (!KEY) throw new Error('BREVO_API_KEY not set')
      const r = await fetch(BREVO + '/smtp/email', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ sender: { name: FROM_NAME, email: FROM_EMAIL }, to: to.map((email) => ({ email })), replyTo: { email: args.email, name: args.first }, subject, htmlContent: html, textContent: text, tags: ['property-insights-cap-alert'] }) })
      if (!r.ok) throw new Error(`Brevo /smtp/email ${r.status}`)
      console.log('property cap alert sent')
    } catch (e) { console.error('property cap alert failed', e.message) }
  })
}

const distinct = new Map() // ip -> Set of address keys looked up in the last 24 h
function tooManyAddresses(ip, key) {
  const k = ipHash(ip), now = Date.now(), e = distinct.get(k)
  const cur = e && now - e.t < 86400000 ? e : { t: now, s: new Set() }
  cur.s.add(key); distinct.set(k, cur)
  if (distinct.size > 50000) distinct.clear()
  return cur.s.size > 12
}
let globalWin = { t: Date.now(), n: 0 }
function globalBusy() { const now = Date.now(); if (now - globalWin.t > 3600000) globalWin = { t: now, n: 0 }; return ++globalWin.n > 1500 }

// ---------- report email ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const clean = (s, n = 200) => String(s ?? '').trim().slice(0, n)
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 200
const unsubUrl = (email) => `${SITE}/api/unsubscribe?e=${encodeURIComponent(email)}&t=${crypto.createHmac('sha256', UNSUB_SECRET).update(email.toLowerCase()).digest('hex').slice(0, 32)}`
const lockOn = () => Date.now() < Date.parse('2027-03-01T05:00:00Z')

let OWN = null
function ownership() { if (OWN) return OWN; for (const f of [path.join(HERE, 'ownership.json'), path.join(HERE, '../content/collections/ownership.json')]) { try { OWN = JSON.parse(fs.readFileSync(f, 'utf8')); return OWN } catch {} } return (OWN = { materials: {} }) }
const matNote = (id) => { const m = ownership().materials?.[id]; return m ? `${m.lifespan[0]} to ${m.lifespan[1]} years. ${m.upkeepNote}` : '' }
let PRICING = null
function pricing() {
  if (PRICING) return PRICING
  for (const f of [path.join(HERE, 'pricing.json'), path.join(HERE, '../content/collections/pricing.json')]) { try { PRICING = JSON.parse(fs.readFileSync(f, 'utf8')); return PRICING } catch {} }
  return { materials: [] }
}

const REC = {
  maintenance: { title: 'Maintenance', text: 'Your answers point to mostly cosmetic wear. Regular cleaning, keeping debris off the boards, refinishing wood on schedule and a yearly look at railings, stairs and connections help a deck last.' },
  repairs: { title: 'Repairs', text: 'Your answers point to wear in specific areas. A professional assessment will tell you whether targeted repairs are the right fix.' },
  resurfacing: { title: 'Resurfacing', text: 'New boards and railings on the existing frame can give you a new deck surface for less than a full rebuild. The framing, footings, connections and overall structure must be professionally assessed first to confirm they can be kept.' },
  replacement: { title: 'Replacement', text: 'Your answers point to substantial wear, structural concerns or a new layout. An on-site professional assessment and preliminary replacement pricing are the best next steps.' },
  new_build: { title: 'New deck construction', text: 'No existing deck. Start with a size and material for preliminary pricing, then a complimentary design consultation.' },
}

export function reportHtml({ first, result, assessment, calc, consent, email, addressLine, link = '', estimate = '' }) {
  const P = pricing()
  const img = (f) => `${SITE}/img/email/${f}`
  const font = "font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif"
  const h2 = (t) => `<div style="font-size:12px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#5C8F31;margin:0 0 10px">${esc(t)}</div>`
  const card = (inner, bg = '#F7F5F0') => `<tr><td style="padding:10px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${bg};border-radius:16px"><tr><td style="padding:22px">${inner}</td></tr></table></td></tr>`
  const p = (t, extra = '') => `<p style="margin:0 0 10px;font-size:15px;line-height:1.6;color:#3f4542;${extra}">${t}</p>`
  const book = `${SITE}/property-insights?${estimate ? 'e=' + encodeURIComponent(estimate) + '&' : ''}utm_source=brevo&utm_medium=email&utm_campaign=property_insights_report#book` // opaque token, no personal info
  const bookBtn = (big) => `<a href="${book}" style="display:inline-block;background:#121614;color:#ffffff;font-weight:800;font-size:${big ? 17 : 15}px;text-decoration:none;padding:${big ? '16px 30px' : '13px 24px'};border-radius:999px">Book my free estimate</a>`
  const cta = (path, label) => `<a href="${SITE}${path}${path.includes('?') ? '&' : '?'}utm_source=brevo&utm_medium=email&utm_campaign=property_insights_report" style="display:inline-block;background:#7CBC42;color:#121614;font-weight:700;font-size:15px;text-decoration:none;padding:13px 24px;border-radius:999px">${esc(label)}</a>`
  let timeline = ''
  if (result && result.events?.length) {
    timeline = result.events.map((e) => `<tr><td style="padding:9px 12px 9px 0;vertical-align:top;font-weight:800;font-size:15px;color:#20252A;width:54px">${e.year || 'n/a'}</td><td style="padding:9px 0;border-bottom:1px solid #ebe7de;font-size:14.5px;line-height:1.5;color:#3f4542">${esc(e.summary)}${e.superseded ? ' <span style="color:#8a8f8b">(later replaced or demolished)</span>' : ''}</td></tr>`).join('')
    timeline = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${timeline}</table>` + p('These are recorded permit events, not confirmation that the work was completed as described.', 'font-size:13px;color:#6b6f6c;margin-top:12px')
  } else {
    timeline = p('No matching permit records were found for this address in the records we have. That does not mean no work was ever done: records can be incomplete, filed under a different address format or outside the years we cover.')
  }
  const deck = result?.deck
  const deckBlock = deck?.found && deck.removed
    ? p(`The most recent deck record at this address is a <b>${esc(deck.latestActionLabel.toLowerCase())}</b> permit from ${deck.latestYear}.`)
    : deck?.found
    ? p(`<b>Your deck permit was issued approximately ${deck.yearsSince} year${deck.yearsSince === 1 ? '' : 's'} ago</b> (${deck.latestYear}).`) + p('Actual deck age depends on when construction was completed and whether the original deck is still there.', 'font-size:13.5px;color:#6b6f6c') + (deck.multiple ? p(`${deck.count} deck-related permits are on record: ${deck.kinds.map((k) => `${k.year} (${esc(k.action.toLowerCase())})`).join(', ')}.`) : '')
    : assessment?.age ? p(`You told us your deck is about <b>${esc(assessment.age)}</b> old.`) : p('No deck permit was found in the records we have.')
  const rec = assessment?.result && REC[assessment.result]
  const assessBlock = rec ? p(`<b>${esc(rec.title)}.</b> ${esc(rec.text)}`) + (assessment.reasons?.length ? `<ul style="margin:6px 0 10px 18px;padding:0;font-size:14px;line-height:1.6;color:#3f4542">${assessment.reasons.slice(0, 6).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : '') + (assessment.hazard ? p('<b>Safety note:</b> based on what you reported, avoid using the affected part of the deck until it has been professionally assessed.', 'background:#FFF4E5;border-radius:10px;padding:12px 14px;color:#7a4a00') : '') + p('This is a preliminary recommendation based on your answers. It is not a structural inspection and it does not confirm that a deck is safe.', 'font-size:13px;color:#6b6f6c') : p('You have not completed the condition check yet. It takes about a minute on the Property Insights page.')
  const mats = (P.materials || []).map((m) => `<tr><td style="padding:8px 10px 8px 0;border-bottom:1px solid #ebe7de;font-weight:700;font-size:14px">${esc(m.label)}</td><td style="padding:8px 0;border-bottom:1px solid #ebe7de;font-size:14px;color:#3f4542">$${m.low} to $${m.high}${m.plus ? '+' : ''} per sq ft installed</td><td style="padding:8px 0 8px 10px;border-bottom:1px solid #ebe7de;font-size:13px;color:#6b6f6c">${esc(matNote(m.id))}</td></tr>`).join('')
  const calcBlock = calc?.price ? p(`Your preliminary price: <b style="font-size:18px">${esc(calc.price)}</b>`) + (calc.selections ? p(esc(calc.selections), 'font-size:13.5px;color:#6b6f6c') : '') + p('Preliminary pricing for a typical Ottawa install, before tax. Final pricing depends on professional measurements, site conditions, structural requirements, material selections and the final scope.', 'font-size:12.5px;color:#6b6f6c') : p('Try the deck cost calculator on the Property Insights page for a preliminary price.')
  const ideas = (result?.ideas || []).map((i) => `<tr><td style="padding:6px 0;font-size:14.5px;line-height:1.55;color:#3f4542"><b style="color:#20252A">${esc(i.title)}.</b> ${esc(i.text)}</td></tr>`).join('')
  const footerMarketing = consent ? `You agreed to receive occasional emails from Ottawa Deck Pro. <a href="${unsubUrl(email)}" style="color:#9ccf6c">Unsubscribe</a> at any time.` : `Because you asked for this report, we may email you about decks and outdoor projects for up to 6 months. <a href="${unsubUrl(email)}" style="color:#9ccf6c">Unsubscribe</a> at any time.`
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#EFEBE2;${font};color:#20252A">
<div style="display:none;max-height:0;overflow:hidden">Your recorded permit history, deck insights and next steps.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EFEBE2"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;border-radius:22px;overflow:hidden">
  <tr><td style="background:#121614;padding:26px 28px;color:#F4F1EA">
    <img src="${img('ottawa-deck-pro-logo-email.png')}" width="44" height="44" alt="Ottawa Deck Pro" style="display:block;border:0;margin-bottom:16px">
    <div style="font-size:12px;font-weight:700;letter-spacing:.24em;color:#9ccf6c;text-transform:uppercase">Personalized Property &amp; Outdoor Living Report</div>
    <div style="font-size:28px;line-height:1.15;font-weight:800;margin-top:10px">Your property. Your possibilities.</div>
    <div style="font-size:15px;color:#cfd2cf;margin-top:10px">${first ? esc(first) + ', here' : 'Here'} is your personalized report for <b style="color:#fff">${esc(addressLine)}</b>.</div>
  </td></tr>
  ${link ? `<tr><td align="center" style="padding:24px 28px 6px"><a href="${SITE}/property-insights?r=${encodeURIComponent(link)}${estimate ? '&e=' + encodeURIComponent(estimate) : ''}&utm_source=brevo&utm_medium=email&utm_campaign=property_insights_report" style="display:inline-block;background:#7CBC42;color:#121614;font-weight:800;font-size:16px;text-decoration:none;padding:15px 28px;border-radius:999px">View your full report</a><div style="font-size:13px;color:#6b6f6c;margin-top:10px;line-height:1.5">Your private link works for 30 days. From the report page you can download a PDF, print it or share it with family. Anyone with the link can see the report, so share it only with people you choose.</div><div style="margin-top:12px">${bookBtn(false)}</div></td></tr>` : ''}
  <tr><td style="height:14px"></td></tr>
  ${card(h2('Recorded improvement timeline') + timeline)}
  ${card(h2('Deck insights') + deckBlock)}
  ${card(h2('Your condition check') + assessBlock, '#F2F7EC')}
  ${card(h2('What would a new deck cost today?') + calcBlock + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px">${mats}</table>`)}
  ${ideas ? card(h2('Ideas for your backyard') + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${ideas}</table>`) : ''}
  <tr><td style="padding:10px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
    <td width="50%" style="padding:0 6px 0 0;vertical-align:top"><img src="${img('3d-deck-design-covered-balcony-email.jpg')}" width="280" alt="3D design of a composite deck under a covered balcony" style="display:block;width:100%;height:auto;border:0;border-radius:14px"><div style="font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#8a8f8b;padding-top:8px;text-align:center">The 3D design</div></td>
    <td width="50%" style="padding:0 0 0 6px;vertical-align:top"><img src="${img('built-deck-covered-balcony-email.jpg')}" width="280" alt="The same deck built by Ottawa Deck Pro" style="display:block;width:100%;height:auto;border:0;border-radius:14px"><div style="font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#5C8F31;padding-top:8px;text-align:center">Built by our crew</div></td>
  </tr></table></td></tr>
  ${card(h2('Planning a 2027 project') + p('1. <b>Plan your investment.</b> Instant online pricing, or a quick call with our team.') + p('2. <b>Meet your deck experts.</b> A complimentary visit to measure and talk through ideas.') + p('3. <b>Visualize your project.</b> A detailed estimate, a 2D layout and realistic 3D renderings.') + p('4. <b>Bring it to life.</b> Approve your proposal and our crew builds it.') + (lockOn() ? p('<b>Winter price lock:</b> sign by February 28, 2027 and lock in 2026 pricing for a build that starts by June 30, 2027.', 'background:#F2F7EC;border-radius:10px;padding:12px 14px') : ''))}
  <tr><td align="center" style="padding:22px 28px 30px">
    ${bookBtn(true)}
    <div style="font-size:13px;color:#6b6f6c;margin-top:8px">Your details are filled in for you. Just add your phone number.</div>
    <div style="font-size:14px;color:#5a5f5c;margin-top:14px">Questions? Call or text <a href="tel:6136391744" style="color:#20252A;font-weight:700;text-decoration:none">${PHONE}</a></div>
  </td></tr>
  <tr><td style="padding:0 24px 26px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px dashed #cfd8c4;border-radius:16px"><tr><td style="padding:18px 20px;font-size:14px;line-height:1.6;color:#3f4542" align="center"><b>Do your friends know how old their deck is?</b><br>Know someone who just bought a home or is planning a backyard? Send them the free tool: <a href="${SITE}/property-insights?utm_source=share&utm_medium=email&utm_campaign=property_insights_referral" style="color:#3E7A1F;font-weight:700">ottawadeckpro.ca/property-insights</a></td></tr></table></td></tr>
  <tr><td style="padding:22px 28px;background:#121614;color:#cfd2cf;font-size:12px;line-height:1.7" align="center">
    <div style="color:#fff;font-weight:700;font-size:13px">Ottawa Deck Pro</div>
    <div>6930 Fallowfield Road, Ottawa, ON · ${PHONE} · <a href="mailto:hello@ottawadeckpro.ca" style="color:#9ccf6c">hello@ottawadeckpro.ca</a> · <a href="${SITE}" style="color:#9ccf6c">ottawadeckpro.ca</a></div>
    <div style="margin-top:10px;color:#8a8f8b;font-size:11px">A permit is not proof the work was built. Not an official City of Ottawa document. This report is not a property inspection, a structural assessment, a certification or a title search; pricing is preliminary and illustrative, not a quote. <a href="https://www.ottawa.ca/opendata" style="color:#8a8f8b">Contains information licensed under the Open Government Licence – City of Ottawa.</a></div>
    <div style="margin-top:10px;color:#8a8f8b">You requested this report on ottawadeckpro.ca. ${footerMarketing}</div>
  </td></tr>
</table></td></tr></table></body></html>`
}

// ---------- Property Insights estimate requests ----------
// Estimate token: AES-256-GCM of { property key, first name, email, expiry }. Opaque in the URL (no readable personal info),
// 30 days, signed by PI_SECRET, revoked with PI_LINK_EPOCH like report links.
const EKEY = crypto.createHash('sha256').update('pi-estimate-token:' + LINK_EPOCH).update(SECRET).digest()
export function makeEstimateToken({ key = '', first = '', email = '' }, days = 30, now = Date.now()) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', EKEY, iv)
  const ct = Buffer.concat([c.update(JSON.stringify({ k: key, f: first, e: email, x: now + days * 86400000 }), 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64url')
}
export function readEstimateToken(t, now = Date.now()) {
  try {
    const b = Buffer.from(String(t || ''), 'base64url'); if (b.length < 29 || b.length > 1200) return null
    const d = crypto.createDecipheriv('aes-256-gcm', EKEY, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28))
    const j = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'))
    if (!j || now > Number(j.x) || !isEmail(j.e)) return null
    return { key: j.k || '', first: clean(j.f, 60), email: j.e }
  } catch { return null }
}
export const estimateUrl = (t) => `${SITE}/property-insights${t ? '?e=' + encodeURIComponent(t) : ''}#book`
/** What the short estimate form is pre-filled with (from a valid token only). */
export function estimateContext(t) {
  const tk = readEstimateToken(t); if (!tk) return null
  const d = db(), prop = tk.key && d ? getProp(d, tk.key) : null
  const result = prop ? publicResult({ key: tk.key, prop, match: 'exact' }, {}) : null
  return { first: tk.first, email: tk.email, address: result ? [tcase(result.address), result.municipality].filter(Boolean).join(', ') : '', result, link: result ? makeReportLink(tk.key) : '' }
}
/** Report context from a private report link (r=), e.g. a shared report: deck record and link, no personal info. */
export function reportLinkContext(r) {
  const f = checkReportLink(r); if (!f) return null
  const result = publicResult(f, {})
  return { first: '', email: '', address: [tcase(result.address), result.municipality].filter(Boolean).join(', '), result, link: clean(r, 300) }
}
export const WANTS = { new: 'New deck', replace: 'Replace my deck', repair: 'Repair or refresh my deck', railing: 'Railing', other: 'Something else' }
export function estimateNotes({ result, want, condition, timeframe, note, link }) {
  return [`Property Insights estimate request`, `Wants: ${WANTS[want] || 'Not given'}`, `Deck record: ${deckLine(result)}`, `Condition: ${COND_LABEL[condition] || 'Not checked'}`,
    `Timeframe: ${TIMEFRAMES.includes(timeframe) ? timeframe : 'Not given'}`, `Private report (30 days): ${reportUrl(link) || 'None'}`, ...(note ? [`Note from the homeowner: ${note}`] : [])].join('\n')
}
/** The one team email for a Property Insights estimate request (replaces the normal lead email).
 *  Awaited by the lead pipeline: if it fails, the request fails like the site estimate form does. Photos are attached here.
 *  Goes to PI_NOTIFY_EMAIL, or to the fallback (LEAD_TO) when that is not set. */
export async function estimateAlert({ name, email, phone, address, want, condition, timeframe, note, attachment = [], skipped = 0, result, link, attribution = {}, fallback = [] }) {
  const to = notifyList().length ? notifyList() : fallback.filter(isEmail)
  if (!to.length) throw new Error('no alert recipients')
  const photos = attachment.length
  const src = attribution && typeof attribution === 'object' ? attribution : {}
  const source = [clean(src.utm_source, 60), clean(src.utm_medium, 60), clean(src.utm_campaign, 60)].filter(Boolean).join(' / ') || (src.ref ? 'Shared link' : 'Direct or organic')
  const when = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', dateStyle: 'long', timeStyle: 'short' }).format(new Date()) + ' (Toronto)'
  const rows = [['Name', name], ['Email', email], ['Phone', phone], ['Address', address], ['Wants', WANTS[want] || 'Not given'], ['Deck record', deckLine(result)], ['Condition', COND_LABEL[condition] || 'Not checked'], ['Timeframe', TIMEFRAMES.includes(timeframe) ? timeframe : 'Not given'], ['Note', note || 'None'], ['Photos', photos ? `${photos} attached` + (skipped ? `, ${skipped} too large to attach` : '') : skipped ? `${skipped} too large to attach` : 'None'], ['Source', source], ['Date', when], ['Private report link (30 days)', reportUrl(link) || 'None (address not matched)']]
  const subject = `ESTIMATE REQUEST: ${name}, ${address}`.replace(/[\r\n]+/g, ' ').slice(0, 180)
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f4f2;font-family:Arial,Helvetica,sans-serif;color:#20252A"><div style="max-width:560px;margin:0 auto;background:#fff;border:2px solid #7CBC42;border-radius:10px;padding:22px 24px">
<p style="margin:0 0 4px;font-size:12px;letter-spacing:1px;color:#fff;background:#3E7A1F;display:inline-block;padding:4px 8px;border-radius:4px;font-weight:bold">ESTIMATE REQUEST</p>
<p style="margin:10px 0 16px;font-size:18px;font-weight:bold">${esc(name)} wants a free estimate</p>
<table style="width:100%;border-collapse:collapse;font-size:14px">${rows.map(([k, v]) => `<tr><td style="padding:7px 10px 7px 0;border-top:1px solid #eee;color:#6b6f6c;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:7px 0;border-top:1px solid #eee">${/^https:\/\//.test(v) ? `<a href="${esc(v)}" style="color:#3E7A1F">Open the report</a>` : k === 'Email' ? `<a href="mailto:${esc(v)}" style="color:#3E7A1F">${esc(v)}</a>` : k === 'Phone' ? `<a href="tel:${esc(String(v).replace(/[^\d+]/g, ''))}" style="color:#3E7A1F">${esc(v)}</a>` : esc(v)}</td></tr>`).join('')}</table>
<p style="margin:16px 0 0;font-size:12px;color:#8a8f8b">Also saved in Jobber and in the lead backup. Reply to this email to answer ${esc(name)} directly.</p></div></body></html>`
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n')
  if (MODE === 'outbox') { fs.mkdirSync(OUTBOX, { recursive: true }); const id = 'estimate-alert-' + Date.now() + '-' + crypto.randomBytes(3).toString('hex'); fs.writeFileSync(path.join(OUTBOX, id + '.html'), html); fs.writeFileSync(path.join(OUTBOX, id + '.json'), JSON.stringify({ to, replyTo: email, subject, photos, tags: ['property-insights-estimate-alert'] }, null, 2)); return }
  if (!KEY) throw new Error('BREVO_API_KEY not set')
  const r = await fetch(BREVO + '/smtp/email', { method: 'POST', signal: AbortSignal.timeout(30000), headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ sender: { name: FROM_NAME, email: FROM_EMAIL }, to: to.map((e) => ({ email: e })), replyTo: { email, name }, subject, htmlContent: html, textContent: text, ...(attachment.length ? { attachment } : {}), tags: ['property-insights-estimate-alert'] }) })
  if (!r.ok) throw new Error(`Brevo /smtp/email ${r.status}`)
  console.log('property estimate alert sent')
}
/** Brevo: PI_LAST_SOURCE=property_insights_estimate, only for an existing contact who consented and is not blocklisted. Never lists or status. */
export function estimateBrevo(email) {
  if (MODE !== 'live' || !KEY || !isEmail(email)) return
  setImmediate(async () => {
    try {
      const c = await brevoGetContact(email)
      if (!c || c.emailBlacklisted || c.attributes?.PI_CONSENT !== true) return console.log('property estimate brevo skipped', !c ? 'no contact' : c.emailBlacklisted ? 'blocklisted' : 'no consent')
      const r = await fetch(`${BREVO}/contacts/${encodeURIComponent(email)}`, { method: 'PUT', signal: AbortSignal.timeout(10000), headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ attributes: { PI_LAST_SOURCE: 'property_insights_estimate', PI_LAST_SOURCE_AT: torontoDate() } }) })
      if (!r.ok && r.status !== 204) throw new Error('Brevo update ' + r.status)
      console.log('property estimate brevo updated')
    } catch (e) { console.error('property estimate brevo failed', e.message) }
  })
}

// ---------- internal lead alert (not marketing) ----------
// Every unlock and every "email my report" request sends a short alert to PI_NOTIFY_EMAIL (comma-separated), with
// reply-to set to the homeowner. Sent whether or not they consented and even if they are blocklisted in Brevo.
// Fire-and-forget: never awaited by the homeowner's request; a failure is logged and nothing else happens.
const ALERT_TAG = 'property-insights-lead-alert'
export const reportUrl = (link) => (link ? `${SITE}/property-insights?r=${encodeURIComponent(link)}` : '')
const notifyList = () => [...new Set(String(process.env.PI_NOTIFY_EMAIL || '').split(',').map((x) => x.trim().toLowerCase()).filter(isEmail))].slice(0, 5)
const COND_LABEL = { maintenance: 'Maintenance', repairs: 'Repairs', resurfacing: 'Resurfacing', replacement: 'Replacement', new_build: 'New build' }
const tcase = (t) => String(t || '').toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\bUnit\b/g, 'unit')
export const deckLine = (result) => { const dk = result?.deck; return dk?.found ? (dk.removed ? `Latest deck record ${dk.latestYear} (later replaced or removed)` : `Deck permit ${dk.latestYear}, about ${dk.yearsSince} years ago`) : result ? 'No deck permit on record' : 'Address not matched to our records' }
export function alertContent({ first, email, phone, consent, body, result, assessment, addressLine, link, updated, now = new Date() }) {
  const src = body.attribution && typeof body.attribution === 'object' ? body.attribution : {}
  const postal = clean(body.postal, 10).toUpperCase()
  const addr = [tcase(addressLine), result?.municipality, 'Ottawa, ON', postal].filter(Boolean).join(', ')
  const tf = clean(body.timeframe, 40), dk = result?.deck
  const source = [clean(src.utm_source, 60), clean(src.utm_medium, 60), clean(src.utm_campaign, 60)].filter(Boolean).join(' / ') || (src.ref ? 'Shared link' : 'Direct or organic')
  const when = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', dateStyle: 'long', timeStyle: 'short' }).format(now) + ' (Toronto)'
  const rows = [
    ['First name', first], ['Email', email], ...(phone ? [['Phone', phone]] : []), ['Address', addr],
    ['Region', (result?.region || clean(body.region, 4)) === 'QC' ? 'Quebec' : 'Ottawa (ON)'],
    ['Deck condition', COND_LABEL[assessment?.result] || 'Not checked yet'],
    ['Deck record', deckLine(result)],
    ['Timeframe', TIMEFRAMES.includes(tf) ? tf : 'Not given'], ['Referred', src.ref ? 'Yes' : 'No'], ['Source', source], ['Started from', piSrcOf(body) ? `Property Insights box on the ${piSrcOf(body)} page` : 'Property Insights page'],
    ['Email consent', consent ? 'Yes, ticked the box' : 'Implied, 6 months (box not ticked)'], ['Report', updated ? 'Updated report' : 'First report'], ['Date', when],
    ['Private report link (30 days)', reportUrl(link) || 'None (address not matched)'],
  ]
  const subject = `New Property Report: ${first}, ${tcase(addressLine)}`.replace(/[\r\n]+/g, ' ').slice(0, 180)
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f4f2;font-family:Arial,Helvetica,sans-serif;color:#20252A">
<div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e3dfd5;border-radius:10px;padding:22px 24px">
<p style="margin:0 0 4px;font-size:12px;letter-spacing:1px;color:#3E7A1F;font-weight:bold">PROPERTY INSIGHTS LEAD ALERT</p>
<p style="margin:0 0 16px;font-size:18px;font-weight:bold">${esc(first)} ${updated ? 'requested an updated report' : 'unlocked a property report'}</p>
<table style="width:100%;border-collapse:collapse;font-size:14px">${rows.map(([k, v]) => `<tr><td style="padding:7px 10px 7px 0;border-top:1px solid #eee;color:#6b6f6c;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:7px 0;border-top:1px solid #eee">${/^https:\/\//.test(v) ? `<a href="${esc(v)}" style="color:#3E7A1F">Open the report</a>` : k === 'Email' ? `<a href="mailto:${esc(v)}" style="color:#3E7A1F">${esc(v)}</a>` : esc(v)}</td></tr>`).join('')}</table>
<p style="margin:16px 0 0;font-size:12px;color:#8a8f8b">Reply to this email to answer ${esc(first)} directly. Internal alert, not sent to the homeowner.</p>
</div></body></html>`
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\nReply to this email to answer ${first} directly.`
  return { subject, html, text, rows }
}
function leadAlert(args) {
  const to = notifyList(); if (!to.length) return // PI_NOTIFY_EMAIL not set: no alert
  setImmediate(async () => {
    try {
      const { subject, html, text } = alertContent(args)
      if (MODE === 'outbox') { fs.mkdirSync(OUTBOX, { recursive: true }); const id = 'alert-' + Date.now() + '-' + crypto.randomBytes(3).toString('hex'); fs.writeFileSync(path.join(OUTBOX, id + '.html'), html); fs.writeFileSync(path.join(OUTBOX, id + '.json'), JSON.stringify({ from: { email: FROM_EMAIL, name: FROM_NAME }, to, replyTo: args.email, subject, tags: [ALERT_TAG] }, null, 2)); console.log('property alert (outbox)'); return }
      if (!KEY) throw new Error('BREVO_API_KEY not set')
      const r = await fetch(BREVO + '/smtp/email', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ sender: { name: FROM_NAME, email: FROM_EMAIL }, to: to.map((email) => ({ email })), replyTo: { email: args.email, name: args.first }, subject, htmlContent: html, textContent: text, tags: [ALERT_TAG] }) })
      if (!r.ok) throw new Error(`Brevo /smtp/email ${r.status}`)
      console.log('property alert sent')
    } catch (e) { console.error('property alert failed', e.message) }
  })
}

async function brevoPost(p, body) {
  const r = await fetch(BREVO + p, { method: 'POST', headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body) })
  if (!r.ok && !(p === '/contacts' && r.status === 204)) throw new Error(`Brevo ${p} ${r.status}: ${(await r.text()).slice(0, 200)}`)
}

// ---------- HTTP ----------
async function readJson(req, max = 20000) {
  const chunks = []; let n = 0
  for await (const c of req) { n += c.length; if (n > max) throw Object.assign(new Error('too large'), { status: 413 }); chunks.push(c) }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') } catch { throw Object.assign(new Error('bad json'), { status: 400 }) }
}

function lookupFrom(body) {
  const parsed = parseAddress(clean(body.street, 160), clean(body.unit, 12), clean(body.postal, 10))
  if (!parsed) return { parsed: null, found: { match: 'invalid' } }
  return { parsed, found: findProperty(parsed) }
}

/** Returns true when the request was a /api/property route and has been answered. */
export async function handle(req, res, ip) {
  const route = req.url.split('?')[0]
  if (!route.startsWith('/api/property/')) return false
  const send = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' }); res.end(JSON.stringify(obj)) }
  try {
    if (req.method === 'GET' && route === '/api/property/places-config') { // public browser key for address autocomplete (restricted to our domain in Google Cloud)
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'public, max-age=3600' }); res.end(JSON.stringify({ key: process.env.PI_GOOGLE_MAPS_KEY || '' })); return true
    }
    if (req.method === 'GET' && route === '/api/property/token') {
      if (over('tok', ip, 40, 600000)) return send(429, { ok: false, error: 'Too many requests. Please try again in a few minutes.' }), true
      return send(200, { ok: true, t: makeToken(ip) }), true
    }
    if (req.method !== 'POST' || !['/api/property/lookup', '/api/property/report', '/api/property/unlock', '/api/property/view', '/api/property/pdf', '/api/property/estimate-start'].includes(route)) return send(404, { ok: false }), true
    if (!db()) return send(503, { ok: false, error: 'Property Insights is temporarily unavailable. Please call ' + PHONE + '.' }), true
    const body = await readJson(req)
    if (clean(body.hp)) return send(200, { ok: true, match: 'none' }), true // honeypot
    if (route === '/api/property/unlock') return send(...(await unlock(body, ip))), true
    if (route === '/api/property/estimate-start') { // pre-fill for the short estimate form, from the opaque token only
      if (over('es', ip, 30, 600000)) return send(429, { ok: false, error: 'Too many requests. Please try again later or call ' + PHONE + '.' }), true
      const c = estimateContext(body.t)
      if (!c) return send(410, { ok: false, error: 'This link has expired. Please fill in your details below.' }), true
      return send(200, { ok: true, first: c.first, email: c.email, address: c.address, reportLink: c.link, deck: deckLine(c.result) }), true
    }
    if (route === '/api/property/pdf') {
      // one-click PDF: property data only with a valid private report link (issued after the email step); otherwise the planning guide
      if (over('pdf', ip, 12, 600000)) return send(429, { ok: false, error: 'Too many downloads. Please try again in a few minutes.' }), true
      for (let w = 0; pdfBusy >= PDF_MAX; w++) { if (w >= 100) return send(503, { ok: false, error: 'Busy, please try again in a moment.' }), true; await new Promise((r) => setTimeout(r, 200)) } // wait in line up to 20 s
      const f = body.r ? checkReportLink(body.r) : null
      if (body.r && !f) return send(410, { ok: false, error: 'This report link has expired. Search your address again for a fresh report.' }), true
      pdfBusy++
      try {
        const { buildReportPdf } = await import('./pdf.mjs')
        const { coverMap } = await import('./map.mjs')
        const map = f ? await coverMap(f.prop.a) : null // aerial view of the address, fetched now and never stored
        const t0 = Date.now()
        // the homeowner's own estimate link: only with a valid token for this same property
        let book = null
        const et = f && readEstimateToken(body.e)
        if (et && et.key === f.key) {
          const url = estimateUrl(clean(body.e, 1200)).replace('#book', '&utm_source=report&utm_medium=pdf&utm_campaign=property_insights_2027#book')
          try { const QR = (await import('qrcode')).default; book = { url, qr: await QR.toBuffer(url, { margin: 1, width: 360, errorCorrectionLevel: 'M', color: { dark: '#121614', light: '#ffffff' } }) } } catch (e) { console.error('pdf qr failed', e.message); book = { url } }
        }
        const buf = await buildReportPdf({ result: f ? publicResult(f, {}) : null, ...pdfInputs(body), map, book })
        console.log('property pdf', f ? 'report' : 'guide', map ? 'aerial' : 'graphic', buf.length, 'bytes', Date.now() - t0, 'ms')
        res.writeHead(200, { 'content-type': 'application/pdf', 'content-length': buf.length, 'content-disposition': 'attachment; filename="Ottawa-Deck-Pro-Property-Report.pdf"', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' })
        res.end(buf); return true
      } finally { pdfBusy-- }
    }
    if (route === '/api/property/view') { // private report link (from the email or shared by the homeowner)
      if (over('vw', ip, 30, 600000)) return send(429, { ok: false, error: 'Too many requests. Please try again later.' }), true
      const f = checkReportLink(body.r)
      if (!f) return send(410, { ok: false, error: 'This report link has expired or is no longer valid. Search the address again for a fresh report.' }), true
      return send(200, { ok: true, ...publicResult(f, {}), linkExpires: new Date(f.exp).toISOString().slice(0, 10) }), true
    }
    const tokErr = checkToken(body.t, ip)
    if (tokErr) return send(tokErr === 'too fast' ? 425 : 403, { ok: false, error: 'Please refresh the page and try again.', code: 'token' }), true

    if (route === '/api/property/lookup') {
      if (body.confirm !== true) return send(400, { ok: false, error: 'Please confirm you own, live at or are authorized to research this property.' }), true
      if (over('lk10', ip, 15, 600000) || over('lk24', ip, 60, 86400000)) return send(429, { ok: false, error: 'You have reached the lookup limit for now. Please try again later or call ' + PHONE + '.' }), true
      if (globalBusy()) return send(503, { ok: false, error: 'Property Insights is busy right now. Please try again shortly.' }), true
      const { parsed, found } = lookupFrom(body)
      if (found.match === 'invalid') return send(400, { ok: false, error: 'Enter a full street address with a house number, for example 123 Main Street.' }), true
      if (found.key && tooManyAddresses(ip, found.key)) return send(429, { ok: false, error: 'You have looked up several properties today. Please call ' + PHONE + ' and we will help.' }), true
      console.log('property lookup', found.match) // no address in logs
      if (['exact', 'close', 'building'].includes(found.match)) return send(200, { ok: true, teaser: true, address: found.prop.a, ...teaserResult(found, ip) }), true
      return send(200, { ok: true, match: found.match, needsCity: !!found.needsCity, coverage: db().coverage }), true // none, ambiguous, needs_unit, outside
    }

    // report request: delivered by email; marketing consent is separate and optional
    if (over('rp', ip, 4, 3600000)) return send(429, { ok: false, error: 'Too many report requests. Please try again later.' }), true
    const first = clean(body.first, 60).replace(/[<>]/g, ''), email = clean(body.email, 200).toLowerCase(), phone = clean(body.phone, 30).replace(/[^\d+()\- .]/g, '')
    if (!first) return send(400, { ok: false, error: 'Please enter your first name.' }), true
    if (!isEmail(email)) return send(400, { ok: false, error: 'Please enter a valid email address.' }), true
    const consent = body.consent === true
    const { parsed, found } = body.street ? lookupFrom(body) : { parsed: null, found: { match: 'none' } }
    const result = ['exact', 'close', 'building'].includes(found.match) ? publicResult(found, parsed) : null
    const addressLine = result ? result.address : (parsed ? `${parsed.num}${parsed.unit ? ' unit ' + parsed.unit : ''} ${parsed.street.full}` : 'your property')
    const a = body.assessment && typeof body.assessment === 'object' ? body.assessment : null
    const assessment = a ? { result: Object.keys(REC).includes(a.result) ? a.result : '', age: clean(a.age, 40), hazard: a.hazard === true, reasons: Array.isArray(a.reasons) ? a.reasons.slice(0, 8).map((r) => clean(r, 160)) : [] } : null
    const c = body.calc && typeof body.calc === 'object' ? body.calc : null
    const calc = c && c.price ? { price: clean(c.price, 60), selections: clean(c.selections, 240) } : null
    if (MODE === 'off') return send(503, { ok: false, error: 'Report emails are not switched on yet. Please call ' + PHONE + '.' }), true
    if (result) { const cap = capCheck(email, found.key); if (!cap.ok) { if (cap.firstBlock) capAlert({ first, email, count: cap.count, addressLine }); return send(403, { ok: false, code: 'cap', error: capMessage() }), true } }
    const link = result ? makeReportLink(found.key) : ''
    leadAlert({ first, email, phone, consent, body, result, assessment, addressLine, link, updated: body.updated === true }) // runs in the background, even if the email below fails
    const mode = await deliver({ first, email, phone, consent, body, result, assessment, calc, addressLine, link, updated: body.updated === true, key: result ? found.key : '' })
    return send(200, { ok: true, mode, estimateToken: makeEstimateToken({ key: result ? found.key : '', first, email }) }), true
  } catch (e) {
    console.error('property error', e.message)
    return send(e.status || 500, { ok: false, error: 'Something went wrong. Please call ' + PHONE + '.' }), true
  }
}

/** Sends (or, locally, saves) the report email; adds the contact to the Brevo list only with marketing consent. Returns the mode used. */
async function deliver({ first, email, phone, consent, body, result, assessment, calc, addressLine, link, updated = false, key = '' }) {
  const region = result?.region || clean(body.region, 4)
  const html = reportHtml({ first, result, assessment, calc, consent, email, addressLine, link, estimate: makeEstimateToken({ key, first, email }) })
  const subject = updated ? 'Your Updated Ottawa Deck Pro Property Report' : 'Your Ottawa Deck Pro Property Report Is Ready'
  if (MODE === 'off') return 'off'
  if (MODE === 'outbox') {
    fs.mkdirSync(OUTBOX, { recursive: true })
    const id = new Date().toISOString().replace(/[:.]/g, '-') + '-' + crypto.randomBytes(3).toString('hex')
    fs.writeFileSync(path.join(OUTBOX, id + '.html'), html)
    fs.writeFileSync(path.join(OUTBOX, id + '.json'), JSON.stringify({ from: { email: FROM_EMAIL, name: FROM_NAME }, replyTo: REPLY_TO, to: email, subject, consent, brevoContact: consent ? contactAttrs({ body, assessment, region }) : null, listId: consent ? (LIST_ID || 'PI_BREVO_LIST_ID not set') : null, impliedListId: IMPLIED_LIST || 'PI_IMPLIED_LIST_ID not set', note: 'local test: Brevo not called. Live: new contact = create + list; existing = attributes + PI_LAST_SOURCE, list added only if not on it and not unsubscribed' }, null, 1))
    console.log('property report (outbox)', consent ? 'with consent' : 'report only')
    return 'outbox'
  }
  await brevoPost('/smtp/email', { sender: { name: FROM_NAME, email: FROM_EMAIL }, to: [{ email, name: first }], replyTo: { email: REPLY_TO, name: FROM_NAME }, subject, htmlContent: html, tags: ['property-insights-report'], headers: { 'List-Unsubscribe': `<${unsubUrl(email)}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } })
  await tagContact({ email, first, consent, body, assessment, region }).then((t) => console.log('property contact', t.action)).catch((e) => console.error('property contact tag failed', e.message))
  console.log('property report sent', consent ? 'with consent' : 'report only')
  return 'live'
}

/** Email step: name + email unlock the full results on screen, and the same report is emailed. */
async function unlock(body, ip) {
  if (clean(body.hp)) return [200, { ok: true, match: 'none' }]
  if (over('ul', ip, 8, 3600000)) return [429, { ok: false, error: 'Too many requests. Please try again later or call ' + PHONE + '.' }]
  const found = checkUnlock(body.u, ip)
  if (!found) return [403, { ok: false, error: 'Your search has expired. Please search your address again.', code: 'expired' }]
  const first = clean(body.first, 60).replace(/[<>]/g, ''), email = clean(body.email, 200).toLowerCase(), phone = clean(body.phone, 30).replace(/[^\d+()\- .]/g, '')
  if (!first) return [400, { ok: false, error: 'Please enter your first name.', field: 'first' }]
  if (!isEmail(email)) return [400, { ok: false, error: 'Please enter a valid email address.', field: 'email' }]
  const cap = capCheck(email, found.key)
  if (!cap.ok) { if (cap.firstBlock) capAlert({ first, email, count: cap.count, addressLine: found.prop && found.prop.a }); return [403, { ok: false, code: 'cap', error: capMessage() }] }
  const consent = body.consent === true
  const result = publicResult(found, {}), link = makeReportLink(found.key) // one link for the homeowner, their email and the alert
  let emailed = 'off'
  try { emailed = await deliver({ first, email, phone, consent, body, result, assessment: null, calc: null, addressLine: result.address, link, key: found.key }) }
  catch (e) { console.error('property unlock email failed', e.message); emailed = 'failed' }
  leadAlert({ first, email, phone, consent, body, result, assessment: null, addressLine: result.address, link, updated: false })
  return [200, { ok: true, ...result, emailed, reportLink: link, estimateToken: makeEstimateToken({ key: found.key, first, email }) }]
}

// Brevo contact attributes for opted-in homeowners. No street address and no permit details are stored in Brevo.
// Brevo date attributes take a date only: the Toronto calendar date, YYYY-MM-DD.
/** Page the visitor started from (the Property Insights box on an SEO page sends ?pi_src=<slug>). Slug only, no personal info. */
export const piSrcOf = (body) => String((body && body.attribution && typeof body.attribution === 'object' ? body.attribution.pi_src : '') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80)
/** PI_LAST_SOURCE: property_insights, or property_insights:<page slug> when the report started from a box on that page. */
export const lastSourceOf = (body) => (piSrcOf(body) ? 'property_insights:' + piSrcOf(body) : 'property_insights')
export const torontoDate = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
const TIMEFRAMES = ['Spring 2027', 'Summer 2027', 'Fall 2027', 'Later', 'Just planning']
/** Brevo tags for opted-in homeowners. One master homeowner nurture runs in Brevo; this file never builds or sends marketing.
 *  No street address, phone or permit details go to Brevo. */
function contactAttrs({ body, assessment, region, consent = true }) {
  const src = body.attribution && typeof body.attribution === 'object' ? body.attribution : {}
  const tf = clean(body.timeframe, 40)
  return {
    PI_ACQ_SOURCE: 'property_insights', ...(consent ? { PI_CONSENT: true, PI_CONSENT_AT: torontoDate(), PI_CONSENT_VERSION: CONSENT_VERSION } : {}),
    PI_CONDITION: assessment?.result || '', PI_TIMEFRAME: TIMEFRAMES.includes(tf) ? tf : '', PI_REGION: ['ON', 'QC'].includes(region) ? region : '', PI_REFERRED: !!src.ref,
  }
}
async function brevoGetContact(email) {
  const r = await fetch(`${BREVO}/contacts/${encodeURIComponent(email)}`, { headers: { 'api-key': KEY, accept: 'application/json' } })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`Brevo get contact ${r.status}`)
  return r.json()
}
/** New contact: created on PI_BREVO_LIST_ID (the master nurture's entry list) with the attributes.
 *  Existing contact: attributes updated, PI_LAST_SOURCE(_AT) set, original PI_ACQ_SOURCE kept, empty values never overwrite.
 *  Blocklisted contact: skipped entirely (no attributes, no list); the report email is still sent.
 *  Added to PI_BREVO_LIST_ID only if not already on it and not unsubscribed from that list.
 *  Never removes from any list and never changes unsubscribe or blocklist status. Returns what was (or would be) done. */
export function tagPlan(existing, attrs, listId = LIST_ID, { consent = true, implied = 0, email = '', lastSource = 'property_insights' } = {}) {
  const now = torontoDate()
  const base = { ...attrs, PI_LAST_SOURCE: lastSource, PI_LAST_SOURCE_AT: now }
  if (existing && existing.emailBlacklisted) return { action: 'skip', reason: 'blocklisted' } // no PI attributes on people who cannot be emailed
  const has = (k, id) => ((existing && existing[k]) || []).map(Number).includes(Number(id))
  // implied list: join unless already on it (then PI_IMPLIED_AT is kept) or unsubscribed from it
  const joinImplied = !!implied && !has('listIds', implied) && !has('listUnsubscribed', implied)
  if (joinImplied) Object.assign(base, { PI_IMPLIED_AT: now, ...(email ? { PI_OPTIN_TOKEN: makeOptinToken(email) } : {}) })
  const joinExpress = consent && !!listId && !has('listIds', listId) && !has('listUnsubscribed', listId)
  const lists = [...(joinExpress ? [listId] : []), ...(joinImplied ? [implied] : [])]
  if (!existing) return { action: 'create', listIds: lists, attributes: base }
  const a = Object.fromEntries(Object.entries(base).filter(([, v]) => v !== '' && v !== null && v !== undefined))
  if (existing.attributes && existing.attributes.PI_ACQ_SOURCE) delete a.PI_ACQ_SOURCE
  const why = (id) => !id ? 'no list set' : has('listIds', id) ? 'already on list' : has('listUnsubscribed', id) ? 'unsubscribed from this list' : ''
  return { action: 'update', attributes: a, ...(lists.length ? { listIds: lists } : {}), listSkipped: consent ? why(listId) : 'no consent', impliedSkipped: why(implied) }
}
async function tagContact({ email, first, consent, body, assessment, region }) {
  if (!consent && !IMPLIED_LIST) return { action: 'none' }
  const attrs = contactAttrs({ body, assessment, region, consent })
  const existing = await brevoGetContact(email)
  const plan = tagPlan(existing, attrs, LIST_ID, { consent, implied: IMPLIED_LIST, email, lastSource: lastSourceOf(body) })
  if (plan.action === 'skip') return plan
  if (plan.action === 'create') {
    if (!plan.listIds.length) return { action: 'skipped', reason: 'no list set' }
    await brevoPost('/contacts', { email, listIds: plan.listIds, attributes: { FIRSTNAME: first, ...plan.attributes } })
  } else {
    // PUT with listIds only adds; unlinkListIds and emailBlacklisted are never sent
    const r = await fetch(`${BREVO}/contacts/${encodeURIComponent(email)}`, { method: 'PUT', headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ attributes: plan.attributes, ...(plan.listIds ? { listIds: plan.listIds } : {}) }) })
    if (!r.ok && r.status !== 204) throw new Error(`Brevo update contact ${r.status}`)
  }
  return plan
}

// ---------- "Keep getting deck tips" opt-in (express consent from a marketing email) ----------
// The token is stored on the contact as PI_OPTIN_TOKEN, so a Brevo email can link to
// https://www.ottawadeckpro.ca/api/property/keep-tips?t={{ contact.PI_OPTIN_TOKEN }}. Encrypted: no readable email in the link.
const OKEY = crypto.createHash('sha256').update('pi-optin-token:' + SECRET.toString('hex')).digest()
export function makeOptinToken(email, now = Date.now()) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', OKEY, iv)
  const ct = Buffer.concat([c.update(JSON.stringify({ e: String(email).toLowerCase(), t: Math.floor(now / 1000) }), 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64url')
}
export function readOptinToken(t, now = Date.now()) {
  try {
    const b = Buffer.from(String(t || ''), 'base64url'); if (b.length < 40 || b.length > 400) return null
    const d = crypto.createDecipheriv('aes-256-gcm', OKEY, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28))
    const o = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'))
    if (!isEmail(o.e) || now / 1000 - o.t > 400 * 86400) return null // valid about 13 months: longer than the 6-month window
    return o.e
  } catch { return null }
}
/** Moves the contact to the express list (LIST_ID) with PI_CONSENT_AT, and off the implied list. Never touches blocklist status. */
export async function optin(t) {
  const email = readOptinToken(t); if (!email) return { state: 'invalid' }
  if (MODE !== 'live' || !KEY || !LIST_ID) return { state: 'error', reason: 'not live' }
  const existing = await brevoGetContact(email)
  if (existing && existing.emailBlacklisted) return { state: 'blocklisted' }
  const attributes = { PI_CONSENT: true, PI_CONSENT_AT: torontoDate(), PI_CONSENT_VERSION: OPTIN_VERSION, PI_LAST_SOURCE: 'property_insights_optin', PI_LAST_SOURCE_AT: torontoDate() }
  if (!existing) await brevoPost('/contacts', { email, listIds: [LIST_ID], attributes })
  else {
    const r = await fetch(`${BREVO}/contacts/${encodeURIComponent(email)}`, { method: 'PUT', signal: AbortSignal.timeout(10000), headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ attributes, listIds: [LIST_ID], ...(IMPLIED_LIST && (existing.listIds || []).map(Number).includes(IMPLIED_LIST) ? { unlinkListIds: [IMPLIED_LIST] } : {}) }) })
    if (!r.ok && r.status !== 204) throw new Error(`Brevo opt-in ${r.status}`)
  }
  console.log('property opt-in', existing ? 'moved' : 'created')
  return { state: 'done' }
}

// ---------- daily cleanup of the implied-consent list ----------
/** Toronto date six calendar months before `today` (YYYY-MM-DD). Contacts with PI_IMPLIED_AT before it are past 6 months. */
export function sixMonthsBefore(today = torontoDate()) {
  const [y, m, d] = today.split('-').map(Number)
  let yy = y, mm = m - 6; if (mm < 1) { mm += 12; yy -= 1 }
  const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate()
  return `${yy}-${String(mm).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`
}
/** Which contacts on the implied list to remove: PI_IMPLIED_AT older than 6 months and not on the express list. */
export function expiredImplied(contacts, today = torontoDate(), express = LIST_ID) {
  const cutoff = sixMonthsBefore(today)
  return contacts.filter((c) => {
    const at = String(c.attributes?.PI_IMPLIED_AT || '').slice(0, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(at)) return false // no date: never removed automatically
    if (express && (c.listIds || []).map(Number).includes(Number(express))) return false // express consent: keep
    return at < cutoff
  })
}
export const cleanupState = { lastRun: null, lastDate: null, checked: 0, removed: 0, noDate: 0, lastError: null }
export async function cleanupImplied(today = torontoDate()) {
  if (!IMPLIED_LIST || !KEY || MODE !== 'live') return { skipped: true }
  if (IMPLIED_LIST === LIST_ID) throw new Error('PI_IMPLIED_LIST_ID must differ from PI_BREVO_LIST_ID')
  const all = []
  for (let offset = 0; offset < 100000; offset += 500) {
    const r = await fetch(`${BREVO}/contacts/lists/${IMPLIED_LIST}/contacts?limit=500&offset=${offset}`, { signal: AbortSignal.timeout(20000), headers: { 'api-key': KEY, accept: 'application/json' } })
    if (!r.ok) throw new Error(`Brevo list contacts ${r.status}`)
    const j = await r.json(); const page = j.contacts || []; all.push(...page)
    if (page.length < 500) break
  }
  const gone = expiredImplied(all, today)
  for (let i = 0; i < gone.length; i += 150) { // removes from the implied list only; never from LIST_ID, never unsubscribes or blocklists
    await brevoPost(`/contacts/lists/${IMPLIED_LIST}/contacts/remove`, { ids: gone.slice(i, i + 150).map((c) => c.id) })
  }
  const noDate = all.filter((c) => !/^\d{4}-\d{2}-\d{2}/.test(String(c.attributes?.PI_IMPLIED_AT || ''))).length
  Object.assign(cleanupState, { lastRun: new Date().toISOString(), lastDate: today, checked: all.length, removed: gone.length, noDate, lastError: null })
  // ids only: logs never contain email addresses
  console.log(`property implied cleanup ${today}: checked ${all.length}, removed ${gone.length} (older than ${sixMonthsBefore(today)}, no express consent)${gone.length ? ', Brevo ids ' + gone.map((c) => c.id).join(',') : ''}${noDate ? `, ${noDate} without PI_IMPLIED_AT left alone` : ''}`)
  return { checked: all.length, removed: gone.map((c) => c.id) }
}
/** Once a day, after 3 a.m. Toronto. */
export function startCleanup() {
  if (!IMPLIED_LIST || !KEY || MODE !== 'live') return
  const tick = () => {
    const now = new Date(), day = torontoDate(now), hour = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: '2-digit', hourCycle: 'h23' }).format(now))
    if (cleanupState.lastDate === day || hour < 3) return
    cleanupState.lastDate = day
    cleanupImplied(day).catch((e) => { cleanupState.lastError = String(e.message).slice(0, 200); console.error('property implied cleanup failed', e.message) })
  }
  setTimeout(tick, 60000).unref(); setInterval(tick, 15 * 60000).unref()
}

/** Full public answer for one address (used by the preview demo builder and tests; same output as the lookup route). */
export function lookupPublic(street, unit = '', postal = '') {
  const { parsed, found } = lookupFrom({ street, unit, postal })
  if (found.match === 'invalid') return { ok: false, error: 'invalid' }
  if (['exact', 'close', 'building'].includes(found.match)) return { ok: true, ...publicResult(found, parsed) }
  return { ok: true, match: found.match, coverage: db()?.coverage }
}
