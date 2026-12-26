// Property Insights API tests against the synthetic fixture (no real addresses, no email sent, no Brevo, no Jobber).
// Run: node tests/property-insights/api.test.mjs
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..')
const PORT = 3999, BASE = `http://127.0.0.1:${PORT}`
const OUTBOX = fs.mkdtempSync('/tmp/pi-outbox-')
const srv = spawn('node', [path.join(ROOT, 'server/api.mjs')], { env: { ...process.env, API_PORT: String(PORT), PI_DB: path.join(ROOT, 'tests/property-insights/fixture.json.gz'), PI_REPORT_EMAIL: 'outbox', PI_OUTBOX: OUTBOX, PI_BREVO_LIST_ID: '99', BREVO_API_KEY: '', BREVO_BASE: 'http://127.0.0.1:9/never', ODP_CRM_API_KEY: '', LEADS_DIR: '', PI_CAP_ALLOW: 'test@example.com' }, stdio: ['ignore', 'pipe', 'pipe'] })
let logs = ''
srv.stdout.on('data', (d) => (logs += d)); srv.stderr.on('data', (d) => (logs += d))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ipN = 1
const results = []
async function t(name, fn) { if (process.env.PI_TEST_TRACE) console.log('START', name); try { await fn(); results.push(['PASS', name]) } catch (e) { results.push(['FAIL', name, e.message]) } }
async function token(ip) { const r = await fetch(BASE + '/api/property/token', { headers: { 'x-real-ip': ip } }); return (await r.json()).t }
async function lookup(body, { ip = `10.0.0.${ipN++}`, wait = 1300, tok } = {}) {
  const tk = tok ?? (await token(ip)); if (wait) await sleep(wait)
  const r = await fetch(BASE + '/api/property/lookup', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ confirm: true, t: tk, ...body }) })
  return { status: r.status, body: await r.json() }
}

async function unlockReq(u, extra = {}, ip) { const r = await fetch(BASE + '/api/property/unlock', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ u, first: 'Test', email: 'test@example.com', consent: false, ...extra }) }); return { status: r.status, body: await r.json() } }
async function full(body, extra = {}) { const ip = `10.1.${ipN++ % 250}.${ipN % 250}`; const t = await lookup(body, { ip }); if (!t.body.unlock) return t; return unlockReq(t.body.unlock, extra, ip) }

for (let i = 0; i < 40; i++) { try { await fetch(BASE + '/api/health'); break } catch { await sleep(150) } }

await t('health reports the property database', async () => { const h = await (await fetch(BASE + '/api/health')).json(); assert.equal(h.property.loaded, true); assert.equal(h.property.properties, 14) })
await t('lookup shows a teaser only: counts and kinds, no years, no deck age, no history', async () => {
  const { body } = await lookup({ street: '20 Testmulti Ave' })
  assert.equal(body.teaser, true); assert.equal(body.count, 3); assert.deepEqual(body.categories.map((c) => c.label), ['Deck permits'])
  assert.ok(!('events' in body) && !('deck' in body)); assert.doesNotMatch(JSON.stringify(body), /20(1|2)\d/)
})
await t('unlock needs a first name and a valid email', async () => {
  const ip = '10.2.0.1'; const tz = await lookup({ street: '10 Testdeck Cres' }, { ip })
  assert.equal((await unlockReq(tz.body.unlock, { first: '' }, ip)).status, 400); assert.equal((await unlockReq(tz.body.unlock, { email: 'bad' }, ip)).status, 400)
  const ok = await unlockReq(tz.body.unlock, {}, ip); assert.equal(ok.status, 200); assert.equal(ok.body.deck.found, true); assert.equal(ok.body.emailed, 'outbox'); assert.ok(ok.body.reportLink)
})
await t('unlock code is bound to the visitor and cannot be forged', async () => {
  const tz = await lookup({ street: '10 Testdeck Cres' }, { ip: '10.2.0.2' })
  assert.equal((await unlockReq(tz.body.unlock, {}, '10.2.0.3')).status, 403)
  const forged = Buffer.from('20||TESTMULTI AVE').toString('base64url') + '.' + tz.body.unlock.split('.').slice(1).join('.')
  assert.equal((await unlockReq(forged, {}, '10.2.0.2')).status, 403)
})
await t('private report link opens the full report; tampered link refused', async () => {
  const u = await full({ street: '40 Testpool Dr' })
  const ok = await (await fetch(BASE + '/api/property/view', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.3.0.1' }, body: JSON.stringify({ r: u.body.reportLink }) })).json()
  assert.equal(ok.ok, true); assert.equal(ok.events[0].category, 'pool'); assert.ok(ok.linkExpires)
  const bad = u.body.reportLink.slice(0, -2) + (u.body.reportLink.endsWith('a') ? 'bb' : 'aa')
  assert.equal((await fetch(BASE + '/api/property/view', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.3.0.1' }, body: JSON.stringify({ r: bad }) })).status, 410)
})
await t('Ottawa-only launch: a Gatineau or Cantley address is answered as outside the area, no data', async () => {
  for (const a of ['12 Rue de la Testerie, Aylmer', '5 Montee Test-Amour, Cantley', '12 Rue Testerie J9H 1A1']) { const { body } = await lookup({ street: a }); assert.equal(body.match, 'outside', a); assert.ok(!('events' in body) && !('unlock' in body)) }
})
await t('PDF: private report link gives a branded PDF; bad link refused; planning guide without a link', async () => {
  const u = await full({ street: '20 Testmulti Ave' })
  const r = await fetch(BASE + '/api/property/pdf', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.30.0.1' }, body: JSON.stringify({ r: u.body.reportLink, first: 'Sam', assessment: { result: 'resurfacing', material: 'pt', reasons: ['Worn stairs'] }, calc: { price: '$20,400 to $32,000+', selections: '20 x 12 ft' }, facing: 'SW', area: 240 }) })
  assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'application/pdf'); assert.match(r.headers.get('content-disposition'), /attachment/)
  const b = Buffer.from(await r.arrayBuffer()); assert.equal(b.slice(0, 4).toString(), '%PDF'); assert.ok(b.length > 200000)
  assert.equal((await fetch(BASE + '/api/property/pdf', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.30.0.2' }, body: JSON.stringify({ r: u.body.reportLink.slice(0, -3) + 'xyz' }) })).status, 410)
  const g = await fetch(BASE + '/api/property/pdf', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.30.0.3' }, body: JSON.stringify({}) }); assert.equal(g.status, 200)
})
await t('PDF: rate limited per visitor', async () => { let last; for (let i = 0; i < 14; i++) last = (await fetch(BASE + '/api/property/pdf', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.30.0.9' }, body: '{}' })).status; assert.equal(last, 429) })
await t('one deck permit', async () => { const { body } = await full({ street: '10 Testdeck Crescent' }); assert.equal(body.match, 'exact'); assert.equal(body.deck.found, true); assert.equal(body.deck.latestYear, 2012); assert.equal(body.deck.count, 1) })
await t('deck details: recorded area only on deck-only permits, plus yard', async () => { const a = await full({ street: '10 Testdeck Cres' }); assert.equal(a.body.deck.details.areaSqFt, 100); assert.equal(a.body.deck.details.yard, 'rear'); const b = await full({ street: '30 Testaddition St' }); assert.equal(b.body.events[0].details?.areaSqFt ?? null, null) })
await t('neighbourhood insights hidden below the privacy threshold', async () => { const a = await full({ street: '10 Testdeck Cres' }); assert.equal(a.body.area, null) })
await t('multiple deck permits keep their own actions', async () => { const { body } = await full({ street: '20 testmulti ave' }); assert.equal(body.deck.count, 3); assert.deepEqual(body.deck.kinds.map((k) => k.action), ['New construction', 'Replacement', 'Extension']); assert.equal(body.deck.latestYear, 2022) })
await t('deck inside an addition permit is found', async () => { const { body } = await full({ street: '30 Testaddition Street' }); assert.equal(body.deck.found, true); assert.ok(body.events[0].also.includes('Home addition')) })
await t('pool but no deck', async () => { const { body } = await full({ street: '40 Testpool Drive' }); assert.equal(body.deck.found, false); assert.equal(body.events[0].category, 'pool'); assert.ok(body.ideas.some((i) => i.id === 'pool')) })
await t('several residential permits in date order', async () => { const { body } = await full({ street: '50 Testreno Way' }); assert.deepEqual(body.events.map((e) => e.year), [2012, 2016, 2018, 2021]); assert.ok(!JSON.stringify(body).match(/windows and siding|Finish the basement/), 'raw descriptions must not leak') })
await t('no matching records', async () => { const { body } = await lookup({ street: '999 Testnowhere Road' }); assert.equal(body.match, 'none'); assert.ok(body.coverage) })
await t('incomplete address is rejected', async () => { const { status, body } = await lookup({ street: 'Testdeck Crescent' }); assert.equal(status, 400); assert.match(body.error, /house number/) })
await t('wrong house number is not matched to a neighbour', async () => { const { body } = await lookup({ street: '11 Testdeck Crescent' }); assert.equal(body.match, 'none') })
await t('street type spelled out (Circle vs CIRC)', async () => { const { body } = await full({ street: '60 Testloop Circle' }); assert.equal(body.match, 'exact'); assert.equal(body.events[0].summary.startsWith('Covered deck'), true) })
await t('street type left off still matches when unique', async () => { const { body } = await lookup({ street: '10 Testdeck' }); assert.equal(body.match, 'close') })
await t('street type left off with two streets of that name asks for more', async () => { const { body } = await lookup({ street: '120 Testtwin' }); assert.equal(body.match, 'ambiguous') })
await t('unit needed when the address has several units', async () => { const { body } = await lookup({ street: '70 Testrow Private' }); assert.equal(body.match, 'needs_unit'); assert.ok(!('events' in body)) })
await t('unit field and Canada Post unit-number style both work', async () => { const a = await full({ street: '70 Testrow Pvt', unit: '2' }); const b = await full({ street: '1-70 Testrow Private' }); assert.equal(a.body.match, 'exact'); assert.equal(b.body.match, 'exact'); assert.equal(a.body.deck.latestAction, 'new'); assert.equal(b.body.deck.latestAction, 'replacement') })
await t('duplicate record across spreadsheets shown once', async () => { const { body } = await full({ street: '80 Testdup St' }); assert.equal(body.events.length, 1) })
await t('demolished house hides the old deck from deck insights', async () => { const { body } = await full({ street: '90 Testrebuild Avenue' }); assert.equal(body.deck.found, false); assert.equal(body.events[0].superseded, true); assert.equal(body.events.length, 3) })
await t('missing permit date handled', async () => { const { body } = await full({ street: '100 Testnodate St' }); assert.equal(body.events[0].year, null); assert.equal(body.deck.found, false); assert.equal(body.deck.undatedOnly, true) })
await t('ambiguous wording flagged as medium confidence', async () => { const { body } = await full({ street: '110 Testbalc Lane' }); assert.equal(body.events[0].confidence, 'medium') })
await t('non-residential and plumbing-only records are excluded', async () => { assert.equal((await lookup({ street: '130 Testoffice Rd' })).body.match, 'none'); assert.equal((await lookup({ street: '140 Testplumb St' })).body.match, 'none') })
await t('postal code that does not match is not a match', async () => { assert.equal((await lookup({ street: '10 Testdeck Cres', postal: 'K1A 0A1' })).body.match, 'none'); assert.equal((await lookup({ street: '10 Testdeck Cres, Ottawa, ON K2S 1A1' })).body.match, 'exact') })
await t('no contractor, permit number or value in any response', async () => { const { body } = await full({ street: '50 Testreno Way' }); const s = JSON.stringify(body); assert.ok(!/TEST CONTRACTOR|1200005|12345|Ward 6/.test(s)) })
await t('ownership confirmation required', async () => { const ip = '10.9.0.1'; const tk = await token(ip); await sleep(1300); const r = await fetch(BASE + '/api/property/lookup', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ street: '10 Testdeck Cres', t: tk }) }); assert.equal(r.status, 400) })
await t('token required, bound to the visitor and not instant', async () => {
  assert.equal((await lookup({ street: '10 Testdeck Cres' }, { tok: '' , wait: 0 })).status, 403)
  const other = await token('10.9.0.2'); await sleep(1300)
  assert.equal((await lookup({ street: '10 Testdeck Cres' }, { ip: '10.9.0.3', tok: other, wait: 0 })).status, 403)
  const ip = '10.9.0.4'; const fast = await token(ip)
  assert.equal((await lookup({ street: '10 Testdeck Cres' }, { ip, tok: fast, wait: 0 })).status, 425)
})
await t('honeypot gets a quiet empty answer', async () => { const { body } = await lookup({ street: '10 Testdeck Cres', hp: 'x' }); assert.equal(body.match, 'none') })
await t('rate limit: 15 lookups per 10 minutes per visitor', async () => {
  const ip = '10.9.9.9'; const tks = [await token(ip), await token(ip), await token(ip)]; await sleep(1300); let last
  for (let i = 0; i < 17; i++) last = (await fetch(BASE + '/api/property/lookup', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ confirm: true, t: tks[Math.floor(i / 6)], street: `${200 + i} Testenum St` }) })).status
  assert.equal(last, 429)
})
await t('report without the box ticked: 6-month notice and unsubscribe link, no express-list wording', async () => {
  const ip = '10.8.0.1'; const tk = await token(ip); await sleep(1300)
  const r = await fetch(BASE + '/api/property/report', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ t: tk, first: 'Sam', email: 'sam@example.com', consent: false, street: '20 Testmulti Ave', assessment: { result: 'resurfacing', age: '10 to 15 years', reasons: ['Boards worn'], hazard: false } }) })
  assert.equal(r.status, 200)
  const mf = fs.readdirSync(OUTBOX).filter((f) => f.endsWith('.json')).find((f) => JSON.parse(fs.readFileSync(path.join(OUTBOX, f), 'utf8')).to === 'sam@example.com')
  const meta = JSON.parse(fs.readFileSync(path.join(OUTBOX, mf), 'utf8'))
  assert.equal(meta.consent, false); assert.equal(meta.brevoContact, null)
  const html = fs.readFileSync(path.join(OUTBOX, mf.replace('.json', '.html')), 'utf8')
  assert.match(html, /up to 6 months/); assert.match(html, /Unsubscribe/); assert.doesNotMatch(html, /You agreed to receive/); assert.match(html, /approximately 4 years ago/); assert.match(html, /Resurfacing/)
})
await t('report with marketing consent: contact prepared without address', async () => {
  const ip = '10.8.0.2'; const tk = await token(ip); await sleep(1300)
  const r = await fetch(BASE + '/api/property/report', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ t: tk, first: 'Alex', email: 'alex@example.com', phone: '613-555-0100', consent: true, street: '40 Testpool Dr', calc: { price: '$20,000 to $30,000', selections: '16 x 12 ft composite' }, attribution: { utm_source: 'postcard' } }) })
  assert.equal(r.status, 200)
  const f = fs.readdirSync(OUTBOX).filter((x) => x.endsWith('.json')).find((x) => JSON.parse(fs.readFileSync(path.join(OUTBOX, x), 'utf8')).to === 'alex@example.com')
  const meta = JSON.parse(fs.readFileSync(path.join(OUTBOX, f), 'utf8'))
  assert.equal(meta.consent, true); assert.equal(meta.listId, 99); assert.equal(meta.brevoContact.PI_CONSENT, true); assert.equal(meta.brevoContact.PI_ACQ_SOURCE, 'property_insights'); assert.equal(meta.brevoContact.PI_CALC_DONE, undefined); assert.equal(meta.brevoContact.PI_PHONE, undefined)
  assert.ok(!JSON.stringify(meta.brevoContact).match(/TESTPOOL|Testpool|40 /), 'no address in Brevo attributes')
  const html = fs.readFileSync(path.join(OUTBOX, f.replace('.json', '.html')), 'utf8')
  assert.match(html, /Unsubscribe/); assert.match(html, /\$20,000 to \$30,000/); assert.match(html, /Poolside living/)
})
await t('report requires a valid email and a name', async () => { const ip = '10.8.0.3'; const tk = await token(ip); await sleep(1300); const r = await fetch(BASE + '/api/property/report', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ t: tk, first: 'X', email: 'nope' }) }); assert.equal(r.status, 400) })
await t('unknown property routes return 404, GET lookup refused', async () => { assert.equal((await fetch(BASE + '/api/property/all')).status, 404); assert.equal((await fetch(BASE + '/api/property/lookup')).status, 404) })
await t('logs never contain an address or email', async () => { assert.doesNotMatch(logs, /TESTDECK|Testdeck|sam@example|alex@example/i) })
await t('existing form routes still answer as before', async () => { const r = await fetch(BASE + '/api/lead', { method: 'POST', headers: { 'x-real-ip': '10.7.0.1' }, body: new FormData() }); assert.equal(r.status, 503) /* no Brevo key in tests: same answer as before this change */ })

// ---------- live Brevo path against a local mock (no real Brevo) ----------
import http from 'node:http'
const calls = []
const ALERT = 'property-insights-lead-alert'
const isAlert = (c) => c.u === '/smtp/email' && (c.body.tags || []).includes(ALERT)
const homeMails = () => calls.filter((c) => c.u === '/smtp/email' && !isAlert(c))
let slowAlerts = false
// ---------- per-email cap: 3 different properties per email in 12 months ----------
await t('cap: the same person (case, +tags, Gmail dots) gets 3 different properties, the 4th is blocked', async () => {
  const a = await full({ street: '10 Testdeck Cres' }, { email: 'Cap.User@gmail.com' }); assert.equal(a.status, 200)
  const b = await full({ street: '20 Testmulti Ave' }, { email: 'capuser+client1@gmail.com' }); assert.equal(b.status, 200)
  const c = await full({ street: '40 Testpool Dr' }, { email: 'c.a.p.u.s.e.r@googlemail.com' }); assert.equal(c.status, 200)
  const d = await full({ street: '50 Testreno Way' }, { email: 'capuser@gmail.com' })
  assert.equal(d.status, 403); assert.equal(d.body.code, 'cap'); assert.match(d.body.error, /3 properties/); assert.match(d.body.error, /property-insights/); assert.doesNotMatch(d.body.error, /[—–]/)
  assert.ok(!('deck' in d.body) && !d.body.reportLink, 'no report data when blocked')
})
await t('cap: the same property never counts twice and still opens after the cap', async () => {
  const again = await full({ street: '10 Testdeck Cres' }, { email: 'CAPUSER@gmail.com' }); assert.equal(again.status, 200); assert.equal(again.body.deck.found, true)
})
await t('cap: "email my report" for a new property is blocked too, the same property is not', async () => {
  const ip = '10.3.0.7'; const tk = await token(ip); await sleep(1300)
  const send = (street) => fetch(BASE + '/api/property/report', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ t: tk, first: 'Cap', email: 'capuser@gmail.com', consent: false, street }) }).then(async (r) => ({ status: r.status, body: await r.json() }))
  const blocked = await send('60 Testloop Circle'); assert.equal(blocked.status, 403); assert.equal(blocked.body.code, 'cap')
  const same = await send('20 Testmulti Ave'); assert.equal(same.status, 200)
})
await t('cap: a different person is not affected, and an allowlisted email has no cap', async () => {
  assert.equal((await full({ street: '50 Testreno Way' }, { email: 'someone.else@example.com' })).status, 200)
  for (const street of ['20 Testmulti Ave', '40 Testpool Dr', '50 Testreno Way', '60 Testloop Circle']) assert.equal((await full({ street }, { email: 'test@example.com' })).status, 200)
})

const mock = http.createServer((req, res) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => {
  calls.push({ m: req.method, u: req.url, body: b ? JSON.parse(b) : null })
  if (req.url.startsWith('/geocode')) { const u = new URL(req.url, 'http://x'); const line = u.searchParams.get('singleLine'); const num = (line.match(/^\d+/) || [])[0]; res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ candidates: /^999 /.test(line) ? [] : [{ score: 100, location: { x: -75.90, y: 45.31 }, attributes: { Addr_type: 'PointAddress', AddNum: /^7 /.test(line) ? '8' : num, RegionAbbr: 'ON' } }] })) }
  if (slowAlerts && req.url === '/smtp/email' && b.includes('property-insights-lead-alert')) { setTimeout(() => { res.writeHead(500); res.end('{}') }, 3000); return }
  if (req.url.startsWith('/tiles/')) { res.writeHead(200, { 'content-type': 'image/jpeg' }); return res.end(fs.readFileSync(path.join(ROOT, 'server/report-assets/frame.jpg'))) }
  if (req.method === 'GET' && req.url.startsWith('/contacts/lists/43/contacts')) { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ contacts: [
    { id: 1, email: 'old1@example.com', listIds: [43], attributes: { PI_IMPLIED_AT: '2026-06-05' } }, { id: 2, email: 'edge@example.com', listIds: [43], attributes: { PI_IMPLIED_AT: '2026-06-06' } },
    { id: 3, email: 'express@example.com', listIds: [42, 43], attributes: { PI_IMPLIED_AT: '2026-01-01' } }, { id: 4, email: 'nodate@example.com', listIds: [43], attributes: {} },
    { id: 5, email: 'old2@example.com', listIds: [7, 43], attributes: { PI_IMPLIED_AT: '2025-12-01' } }, { id: 6, email: 'recent@example.com', listIds: [43], attributes: { PI_IMPLIED_AT: '2026-11-30' } }], count: 6 })) }
  if (req.method === 'GET' && req.url.startsWith('/contacts/')) { const e = decodeURIComponent(req.url.split('/')[2]); const known = { 'existing@example.com': { listIds: [7], attributes: { PI_ACQ_SOURCE: 'quote_form', PI_CONDITION: 'repairs' } }, 'onlist@example.com': { listIds: [7, 42], attributes: { PI_ACQ_SOURCE: 'website' } }, 'blocked@example.com': { emailBlacklisted: true, listIds: [7], attributes: {} }, 'listunsub@example.com': { listIds: [7], listUnsubscribed: [42], attributes: {} }, 'consented@example.com': { listIds: [42], attributes: { PI_CONSENT: true } }, 'blockedc@example.com': { emailBlacklisted: true, listIds: [42], attributes: { PI_CONSENT: true } }, 'implied@example.com': { listIds: [43], attributes: { PI_IMPLIED_AT: '2026-10-01', PI_ACQ_SOURCE: 'property_insights' } }, 'unsub43@example.com': { listIds: [7], listUnsubscribed: [43], attributes: {} }, 'implied.optin@example.com': { listIds: [43], attributes: { PI_IMPLIED_AT: '2026-11-01' } } }
    if (known[e]) { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ email: e, ...known[e] })) } res.writeHead(404); return res.end('{}') }
  res.writeHead(req.method === 'PUT' ? 204 : 201, { 'content-type': 'application/json' }); res.end('{}') }) }).listen(3998)
// mock ODP CRM: POST /api/public/v1/leads (201 new, 200 when the external_id repeats); crmFail = 500
let crmFail = false
const crmCalls = []
const crmSeen = new Map()
http.createServer((req, res) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => {
  const body = JSON.parse(b || '{}'); crmCalls.push({ url: req.url, auth: req.headers.authorization, body })
  const json = (st, o) => { res.writeHead(st, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)) }
  if (crmFail) return json(500, { error: { code: 'server_error', message: 'database down' } })
  if (req.method !== 'POST' || req.url !== '/api/public/v1/leads') return json(404, { error: { code: 'not_found' } })
  if (req.headers.authorization !== 'Bearer crm-test-key') return json(401, { error: { code: 'unauthorized' } })
  if (crmSeen.has(body.external_id)) return json(200, { lead: crmSeen.get(body.external_id) })
  const lead = { id: 'L' + (crmSeen.size + 1), number: 1000 + crmSeen.size, status: 'new' }; crmSeen.set(body.external_id, lead); json(201, { lead })
}) }).listen(3996)
const LPORT = 3997, LBASE = `http://127.0.0.1:${LPORT}`
let liveLog = ''
const live = spawn('node', [path.join(ROOT, 'server/api.mjs')], { env: { ...process.env, API_PORT: String(LPORT), PI_DB: path.join(ROOT, 'tests/property-insights/fixture.json.gz'), PI_REPORT_EMAIL: 'live', PI_BREVO_LIST_ID: '42', PI_IMPLIED_LIST_ID: '43', BREVO_API_KEY: 'xkeysib-test', BREVO_BASE: 'http://127.0.0.1:3998', PI_ARCGIS_KEY: 'test-key', PI_GOOGLE_MAPS_KEY: 'test-browser-key', PI_NOTIFY_EMAIL: 'alerts@example.test, Owner@Example.test, not-an-email', PI_ARCGIS_GEOCODE: 'http://127.0.0.1:3998/geocode', PI_ARCGIS_TILES: 'http://127.0.0.1:3998/tiles', ODP_CRM_API_KEY: 'crm-test-key', ODP_CRM_URL: 'http://127.0.0.1:3996/', LEADS_DIR: '' }, stdio: ['ignore', 'pipe', 'pipe'] }); live.stdout.on('data', (d) => (liveLog += d)); live.stderr.on('data', (d) => (liveLog += d))
for (let i = 0; i < 40; i++) { try { await fetch(LBASE + '/api/health'); break } catch { await sleep(150) } }
async function liveUnlock(street, extra, ip) {
  const tk = (await (await fetch(LBASE + '/api/property/token', { headers: { 'x-real-ip': ip } })).json()).t; await sleep(1300)
  const lk = await (await fetch(LBASE + '/api/property/lookup', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ confirm: true, t: tk, street }) })).json()
  const r = await fetch(LBASE + '/api/property/unlock', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ u: lk.unlock, first: 'Alex', ...extra }) })
  await sleep(400); return r.json()
}
await t('Brevo: new opted-in contact is created on the list with the Property Insights tags', async () => {
  calls.length = 0
  const r = await liveUnlock('40 Testpool Dr', { email: 'new@example.com', consent: true, timeframe: 'Summer 2027', attribution: { ref: 'abc123' }, region: 'ON' }, '10.20.0.1')
  assert.equal(r.emailed, 'live')
  const mail = homeMails()[0]; assert.ok(mail); assert.equal(mail.body.subject, 'Your Ottawa Deck Pro Property Report Is Ready'); assert.deepEqual(mail.body.sender, { name: 'Ottawa Deck Pro', email: 'hello@ottawadeckpro.ca' }); assert.equal(mail.body.replyTo.email, 'hello@ottawadeckpro.ca')
  const c = calls.find((x) => x.m === 'POST' && x.u === '/contacts'); assert.ok(c, 'contact created')
  assert.deepEqual(c.body.listIds, [42, 43]); const a = c.body.attributes
  assert.equal(a.PI_ACQ_SOURCE, 'property_insights'); assert.equal(a.PI_CONSENT, true); assert.match(a.PI_CONSENT_AT, /^\d{4}-\d{2}-\d{2}$/); assert.equal(a.PI_CONSENT_VERSION, 'pi-consent-2026-12-06-v2'); assert.match(a.PI_IMPLIED_AT, /^\d{4}-\d{2}-\d{2}$/); assert.ok(a.PI_OPTIN_TOKEN); assert.equal(a.PI_TIMEFRAME, 'Summer 2027'); assert.equal(a.PI_REGION, 'ON'); assert.equal(a.PI_REFERRED, true); assert.equal(a.PI_LAST_SOURCE, 'property_insights'); assert.match(a.PI_LAST_SOURCE_AT, /^\d{4}-\d{2}-\d{2}$/)
  assert.doesNotMatch(JSON.stringify(c.body), /TESTPOOL|Testpool|40 /i)
})
await t('Brevo: existing contact not on the list is added to it, source kept, last source set', async () => {
  calls.length = 0
  await liveUnlock('10 Testdeck Cres', { email: 'existing@example.com', consent: true }, '10.20.0.2')
  assert.ok(!calls.some((x) => x.m === 'POST' && x.u === '/contacts'), 'not re-created')
  const u = calls.find((x) => x.m === 'PUT'); assert.ok(u, 'updated')
  assert.deepEqual(u.body.listIds, [42, 43]); assert.equal(u.body.unlinkListIds, undefined); assert.equal(u.body.emailBlacklisted, undefined)
  assert.equal(u.body.attributes.PI_ACQ_SOURCE, undefined); assert.equal(u.body.attributes.PI_CONDITION, undefined); assert.equal(u.body.attributes.PI_CONSENT, true)
  assert.equal(u.body.attributes.PI_LAST_SOURCE, 'property_insights'); assert.ok(u.body.attributes.PI_LAST_SOURCE_AT)
})
await t('Brevo: contact already on the express list is not re-added to it (joins the 6-month list only)', async () => {
  calls.length = 0
  await liveUnlock('10 Testdeck Cres', { email: 'onlist@example.com', consent: true }, '10.20.0.4')
  const u = calls.find((x) => x.m === 'PUT'); assert.ok(u); assert.deepEqual(u.body.listIds, [43]); assert.equal(u.body.attributes.PI_LAST_SOURCE, 'property_insights')
})
await t('Brevo: blocklisted contact gets no attributes and no list; report email still sent', async () => {
  calls.length = 0
  const r = await liveUnlock('10 Testdeck Cres', { email: 'blocked@example.com', consent: true }, '10.20.0.5')
  assert.equal(r.emailed, 'live'); assert.ok(calls.some((x) => x.u === '/smtp/email'))
  assert.ok(!calls.some((x) => x.m === 'PUT' || (x.m === 'POST' && x.u === '/contacts')), 'no contact write')
})
await t('Brevo: contact unsubscribed from the list is not re-added; attributes only, status untouched', async () => {
  calls.length = 0
  await liveUnlock('10 Testdeck Cres', { email: 'listunsub@example.com', consent: true }, '10.20.0.6')
  const u = calls.find((x) => x.m === 'PUT'); assert.ok(u); assert.deepEqual(u.body.listIds, [43]); assert.equal(u.body.emailBlacklisted, undefined); assert.equal(u.body.unlinkListIds, undefined)
})
await t('Brevo: dates are the Toronto calendar date (7:30 PM Toronto is still that day)', async () => {
  const { torontoDate } = await import(path.join(ROOT, 'server/property.mjs'))
  assert.equal(torontoDate(new Date('2026-12-07T00:30:00Z')), '2026-12-06'); assert.equal(torontoDate(new Date('2026-07-01T03:59:00Z')), '2026-06-30')
})
await t('Brevo: the follow-up report email after an unlock uses the updated subject', async () => {
  calls.length = 0; const ip = '10.20.0.7'
  const tk = (await (await fetch(LBASE + '/api/property/token', { headers: { 'x-real-ip': ip } })).json()).t; await sleep(1300)
  const send = (updated) => fetch(LBASE + '/api/property/report', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ t: tk, first: 'Alex', email: 'noconsent@example.com', consent: false, street: '10 Testdeck Cres', updated, assessment: { result: 'repairs' } }) })
  assert.equal((await send(true)).status, 200); await sleep(300)
  assert.equal(homeMails().pop().body.subject, 'Your Updated Ottawa Deck Pro Property Report')
  assert.equal((await send(false)).status, 200); await sleep(300)
  assert.equal(homeMails().pop().body.subject, 'Your Ottawa Deck Pro Property Report Is Ready')
})

await t('PDF cover: aerial view of the address when the key is set; address only is sent; nothing else', async () => {
  calls.length = 0; liveLog = ''
  const r = await liveUnlock('20 Testmulti Ave', { email: 'noconsent@example.com', consent: false }, '10.20.0.9')
  const pdf = await fetch(LBASE + '/api/property/pdf', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.20.0.9' }, body: JSON.stringify({ r: r.reportLink, first: 'Alex' }) })
  assert.equal(pdf.status, 200); assert.equal(pdf.headers.get('content-type'), 'application/pdf'); await pdf.arrayBuffer(); await sleep(200)
  const g = calls.find((c) => c.u.startsWith('/geocode')); assert.ok(g, 'geocoded')
  const q = new URL(g.u, 'http://x').searchParams; assert.equal(q.get('singleLine'), '20 TESTMULTI AVE, Ottawa, ON'); assert.equal(q.get('forStorage'), 'false'); assert.doesNotMatch(g.u, /Alex|example\.com/i)
  assert.ok(calls.filter((c) => c.u.startsWith('/tiles/19/')).length >= 6, 'imagery tiles at zoom 19'); assert.match(liveLog, /property pdf report aerial/)
})
await t('PDF cover: no confident match (other civic number, or none) means the branded graphic, still a PDF', async () => {
  const { coverMap } = await import(path.join(ROOT, 'server/map.mjs'))
  const env = { ...process.env }; Object.assign(process.env, { PI_ARCGIS_KEY: 'k', PI_ARCGIS_GEOCODE: 'http://127.0.0.1:3998/geocode', PI_ARCGIS_TILES: 'http://127.0.0.1:3998/tiles' })
  assert.equal(await coverMap('7 Wrong St'), null); assert.equal(await coverMap('999 Nowhere Rd'), null); assert.ok((await coverMap('20 Testmulti Ave'))?.tiles.length >= 6)
  delete process.env.PI_ARCGIS_KEY; assert.equal(await coverMap('20 Testmulti Ave'), null); Object.assign(process.env, env)
})
await t('Cost of ownership uses the owner-approved upkeep numbers (range)', async () => {
  const { costRows } = await import(path.join(ROOT, 'server/pdf.mjs'))
  const rows = Object.fromEntries(costRows(300, 20, false, null).map((r) => [r.id, r]))
  assert.deepEqual(rows.pt.restains, [6, 10]); assert.deepEqual(rows.pt.stain, [6 * 300 * (8 + 4), 10 * 300 * (12 + 4)])
  assert.deepEqual(rows.cedar.stain, rows.pt.stain); assert.deepEqual(rows.composite.stain, [0, 0]); assert.deepEqual(rows.pvc.stain, [0, 0])
  assert.equal(rows.composite.upkeep[0], 20 * rows.composite.build[0] * 0.003)
  const own = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/collections/ownership.json'), 'utf8')); assert.equal(own.confirmed, true)
})

await t('Autocomplete: browser key served only from the env var; empty without it', async () => {
  assert.deepEqual(await (await fetch(LBASE + '/api/property/places-config')).json(), { key: 'test-browser-key' })
  assert.deepEqual(await (await fetch(BASE + '/api/property/places-config')).json(), { key: '' })
})
await t('Google-style addresses match our records (full street types, directions, units, French names)', async () => {
  const code = `process.env.PI_DB = ${JSON.stringify(path.join(ROOT, 'server/data/property-insights.json.gz'))}; console.log = () => {}
const { lookupPublic } = await import(${JSON.stringify(path.join(ROOT, 'server/property.mjs'))})
const out = {}; for (const q of ['122 Osprey Crescent', '122 Osprey Crescent, Kanata, ON K2M 2Z9, Canada', '986 Cahill Drive West', '185 Urbancrest Private', '19-260 York Street', '260 York Street #19', '102 Chemin de la Crevasse', '1313 Cour du Grand-Chêne', '2801 Promenade des Mésanges', '9999 Chemin de la Crevasse', '122 Rue Osprey']) out[q] = lookupPublic(q).address || null
process.stdout.write(JSON.stringify(out))`
  const r = await new Promise((res) => { const c = spawn('node', ['--input-type=module', '-e', code]); let o = ''; c.stdout.on('data', (d) => (o += d)); c.on('close', () => res(JSON.parse(o))) })
  assert.equal(r['122 Osprey Crescent'], '122 OSPREY CRES'); assert.equal(r['122 Osprey Crescent, Kanata, ON K2M 2Z9, Canada'], '122 OSPREY CRES'); assert.equal(r['986 Cahill Drive West'], '986 CAHILL DR W'); assert.equal(r['185 Urbancrest Private'], '185 URBANCREST PRIV')
  assert.match(r['19-260 York Street'], /260 unit 19 YORK ST/); assert.match(r['260 York Street #19'], /260 unit 19 YORK ST/)
  assert.equal(r['102 Chemin de la Crevasse'], '102 CREVASSE CHEMIN DE LANE'); assert.equal(r['1313 Cour du Grand-Chêne'], '1313 GRAND CHENE COUR DU CRT'); assert.equal(r['2801 Promenade des Mésanges'], '2801 DES MESANGES DR')
  assert.equal(r['9999 Chemin de la Crevasse'], null); assert.equal(r['122 Rue Osprey'], null)
})

const waitAlert = async (n = 1) => { for (let i = 0; i < 40 && calls.filter(isAlert).length < n; i++) await sleep(50); return calls.filter(isAlert) }
await t('Lead alert: every unlock alerts the team (no consent needed), reply-to the homeowner, exact subject, all fields', async () => {
  calls.length = 0
  const r = await liveUnlock('10 Testdeck Cres', { email: 'noconsent@example.com', consent: false, first: 'Alex', timeframe: 'Spring 2027', attribution: { utm_source: 'postcard', utm_medium: 'direct_mail', utm_campaign: 'property_insights_2027' }, postal: 'k2m 2z9' }, '10.40.0.1')
  const [al] = await waitAlert(); assert.ok(al, 'alert sent')
  assert.deepEqual(al.body.to, [{ email: 'alerts@example.test' }, { email: 'owner@example.test' }]); assert.deepEqual(al.body.sender, { name: 'Ottawa Deck Pro', email: 'hello@ottawadeckpro.ca' })
  assert.deepEqual(al.body.replyTo, { email: 'noconsent@example.com', name: 'Alex' }); assert.deepEqual(al.body.tags, ['property-insights-lead-alert'])
  assert.equal(al.body.subject, 'New Property Report: Alex, 10 Testdeck Cres')
  const tx = al.body.textContent
  for (const re of [/First name: Alex/, /Email: noconsent@example\.com/, /Address: 10 Testdeck Cres, .*Ottawa, ON, K2M 2Z9/, /Region: Ottawa \(ON\)/, /Deck condition: Not checked yet/, /Timeframe: Spring 2027/, /Referred: No/, /Source: postcard \/ direct_mail \/ property_insights_2027/, /Email consent: Implied, 6 months/, /Report: First report/, /Date: .*\(Toronto\)/]) assert.match(tx, re)
  assert.ok(tx.includes('Private report link (30 days): https://www.ottawadeckpro.ca/property-insights?r=' + encodeURIComponent(r.reportLink)), 'clickable report link')
  // the homeowner's own email has none of it
  const home = homeMails()[0]; assert.ok(home); assert.doesNotMatch(home.body.htmlContent, /LEAD ALERT|Marketing consent|alerts@example/); assert.equal(home.body.to[0].email, 'noconsent@example.com'); assert.ok(!(home.body.tags || []).includes(ALERT))
})
await t('Lead alert: blocklisted contact still alerts the team; updated report says so', async () => {
  calls.length = 0
  await liveUnlock('10 Testdeck Cres', { email: 'blocked@example.com', consent: true }, '10.40.0.2')
  const [al] = await waitAlert(); assert.ok(al); assert.match(al.body.textContent, /Email consent: Yes, ticked the box/); assert.match(al.body.textContent, /Report: First report/)
  calls.length = 0; const ip = '10.40.0.3'
  const tk = (await (await fetch(LBASE + '/api/property/token', { headers: { 'x-real-ip': ip } })).json()).t; await sleep(1300)
  const rr = await fetch(LBASE + '/api/property/report', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ t: tk, first: 'Alex', email: 'noconsent@example.com', consent: false, street: '10 Testdeck Cres', updated: true, assessment: { result: 'repairs' } }) })
  assert.equal(rr.status, 200); const [u] = await waitAlert(); assert.ok(u); assert.match(u.body.textContent, /Report: Updated report/); assert.match(u.body.textContent, /Deck condition: Repairs/)
})
await t('Lead alert: a slow or failing alert never slows or breaks the homeowner', async () => {
  slowAlerts = true; calls.length = 0
  const t0 = Date.now(); const r = await liveUnlock('10 Testdeck Cres', { email: 'noconsent@example.com', consent: false }, '10.40.0.4')
  assert.ok(Date.now() - t0 < 2500, 'unlock not delayed (' + (Date.now() - t0) + ' ms incl. 1.3 s token wait)'); assert.equal(r.emailed, 'live')
  await sleep(3300); slowAlerts = false
  const h = await (await fetch(LBASE + '/api/health')).json(); assert.equal(h.ok, true)
})
await t('Lead alert: no PI_NOTIFY_EMAIL means no alert', async () => {
  const before = fs.existsSync(OUTBOX) ? fs.readdirSync(OUTBOX).filter((f) => f.startsWith('alert-')).length : 0
  await full({ street: '10 Testdeck Cres' }); await sleep(300)
  const after = fs.existsSync(OUTBOX) ? fs.readdirSync(OUTBOX).filter((f) => f.startsWith('alert-')).length : 0
  assert.equal(after, before)
})

// ---------- Book my free estimate ----------
const est = async (fields, ip, photo) => { const fd = new FormData(); for (const [k, v] of Object.entries(fields)) fd.set(k, v); if (photo) fd.append('photos', new Blob([fs.readFileSync(path.join(ROOT, 'server/report-assets/frame.jpg'))], { type: 'image/jpeg' }), 'deck.jpg'); const r = await fetch(LBASE + '/api/property/estimate', { method: 'POST', headers: { 'x-real-ip': ip }, body: fd }); return { status: r.status, body: await r.json() } }
const waitFor = async (fn, ms = 2000) => { for (let i = 0; i < ms / 50; i++) { const v = fn(); if (v) return v; await sleep(50) } return null }
await t('Estimate: unlock returns an opaque token (no readable personal info); it pre-fills the form; a tampered token is refused', async () => {
  const r = await liveUnlock('10 Testdeck Cres', { email: 'alex.token@example.com', consent: false }, '10.50.0.1')
  assert.ok(r.estimateToken && r.estimateToken.length > 40); assert.doesNotMatch(r.estimateToken, /alex|example/i); assert.doesNotMatch(Buffer.from(r.estimateToken, 'base64url').toString('latin1'), /alex|example\.com/i)
  const s = await (await fetch(LBASE + '/api/property/estimate-start', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.50.0.1' }, body: JSON.stringify({ t: r.estimateToken }) })).json()
  assert.equal(s.ok, true); assert.equal(s.first, 'Alex'); assert.equal(s.email, 'alex.token@example.com'); assert.match(s.address, /^10 Testdeck Cres/); assert.ok(s.reportLink)
  const bad = r.estimateToken.slice(0, -4) + (r.estimateToken.slice(-4) === 'AAAA' ? 'BBBB' : 'AAAA')
  assert.equal((await fetch(LBASE + '/api/property/estimate-start', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.50.0.1' }, body: JSON.stringify({ t: bad }) })).status, 410)
  // the homeowner's report email carries the Book button with the token, not their details
  const home = homeMails().find((m) => m.body.to[0].email === 'alex.token@example.com'); assert.ok(home); assert.match(home.body.htmlContent, /Book my free estimate/); assert.match(home.body.htmlContent, /property-insights\?e=[A-Za-z0-9_-]{40,}/)
})
await t('Estimate: one team email (the ESTIMATE REQUEST alert, with photos), no normal lead email; customer confirmation kept; CRM lead with the report notes', async () => {
  const r = await liveUnlock('10 Testdeck Cres', { email: 'alex.new@example.com', consent: false }, '10.50.0.2')
  calls.length = 0; crmCalls.length = 0
  const o = await est({ t: r.estimateToken, phone: '613-555-1212', want: 'replace', timeframe: 'Spring 2027', condition: 'resurfacing', note: 'Old boards are soft.' }, '10.50.0.2', true)
  assert.equal(o.status, 200, JSON.stringify(o.body))
  assert.ok(await waitFor(() => calls.find((c) => c.u === '/smtp/email' && (c.body.tags || []).includes('property-insights-estimate-alert'))))
  await sleep(300); assert.ok(!calls.some((c) => c.u === '/smtp/email' && (c.body.tags || []).includes('website-lead')), 'no normal lead email')
  const leadMail = calls.find((c) => c.u === '/smtp/email' && (c.body.tags || []).includes('property-insights-estimate-alert'))
  assert.equal(leadMail.body.to.length, 2); assert.equal(leadMail.body.attachment.length, 1); assert.match(leadMail.body.textContent, /Photos: 1 attached/)
  assert.ok(await waitFor(() => calls.find((c) => c.u === '/smtp/email' && (c.body.tags || []).includes('lead-confirmation'))), 'customer confirmation')
  const al = await waitFor(() => calls.find((c) => c.u === '/smtp/email' && (c.body.tags || []).includes('property-insights-estimate-alert')))
  assert.ok(al, 'estimate alert'); assert.match(al.body.subject, /^ESTIMATE REQUEST: Alex, 10 Testdeck Cres/); assert.deepEqual(al.body.replyTo, { email: 'alex.new@example.com', name: 'Alex' }); assert.deepEqual(al.body.to, [{ email: 'alerts@example.test' }, { email: 'owner@example.test' }])
  assert.match(al.body.textContent, /Phone: 613-555-1212/); assert.match(al.body.textContent, /Wants: Replace my deck/); assert.match(al.body.textContent, /Condition: Resurfacing/); assert.match(al.body.textContent, /Private report link \(30 days\): https:\/\/www\.ottawadeckpro\.ca\/property-insights\?r=/)
  const rq = await waitFor(() => crmCalls.find((c) => c.url === '/api/public/v1/leads'))
  assert.ok(rq, 'CRM lead'); assert.equal(crmCalls.length, 1, 'exactly one CRM call'); assert.equal(rq.auth, 'Bearer crm-test-key')
  const L = rq.body
  assert.equal(L.service, 'Property Insights'); assert.equal(L.name, 'Alex'); assert.equal(L.email, 'alex.new@example.com'); assert.equal(L.phone, '613-555-1212'); assert.equal(L.heard_about, 'Property Insights')
  assert.match(L.address, /10 Testdeck Cres/); assert.match(L.external_id, /^[a-z0-9]+-[0-9a-f]{8}$/)
  assert.equal(L.details.wants, 'Deck: replace'); assert.equal(L.details.timeframe, 'Spring 2027'); assert.equal(L.details.condition, 'resurfacing')
  for (const re of [/Old boards are soft\./, /Wants: Replace my deck/, /Deck record: /, /Condition: Resurfacing/, /Timeframe: Spring 2027/, /Private report \(30 days\): https:\/\/www\.ottawadeckpro\.ca\/property-insights\?r=/]) assert.match(L.message, re)
  await sleep(300); assert.ok(!calls.some((c) => (c.body?.tags || []).includes('crm-failed')), 'no Not saved in the CRM email')
})
await t('Estimate: the email\'s View-report link also carries the pre-fill code; a request from a shared report link (no code) still gets the deck record and report link', async () => {
  const r = await liveUnlock('10 Testdeck Cres', { email: 'view.link@example.com', consent: false }, '10.50.0.9')
  const home = homeMails().find((m) => m.body.to[0].email === 'view.link@example.com')
  assert.match(home.body.htmlContent, /property-insights\?r=[^"&]+&e=[A-Za-z0-9_-]{40,}&utm_source=brevo[^"]*"[^>]*>View your full report/)
  calls.length = 0; crmCalls.length = 0
  assert.equal((await est({ r: r.reportLink, first: 'Jo', email: 'jo.family@example.com', address: '10 Testdeck Cres, Ottawa', phone: '613-555-4545', want: 'repair' }, '10.50.0.10')).status, 200)
  const al = await waitFor(() => calls.find((c) => c.u === '/smtp/email' && (c.body.tags || []).includes('property-insights-estimate-alert')))
  assert.match(al.body.textContent, /Deck record: (?!None|No)/); assert.ok(al.body.textContent.includes('property-insights?r=' + encodeURIComponent(r.reportLink)))
  const rq = await waitFor(() => crmCalls.find((c) => c.body.email === 'jo.family@example.com')); assert.match(rq.body.message, /Private report \(30 days\): https:/)
  crmCalls.length = 0
  assert.equal((await est({ r: 'bogus.1.2', first: 'Jo', email: 'jo2@example.com', address: '1 Test St', phone: '613-555-4546', want: 'repair' }, '10.50.0.11')).status, 200, 'bad report link is ignored, request still goes through')
  assert.ok(await waitFor(() => crmCalls.find((c) => c.body.email === 'jo2@example.com')), 'settled before the next test')
})
await t('CRM: if the CRM fails, the lead still goes through and the office gets a "Not saved in the CRM" email with the details', async () => {
  crmFail = true; calls.length = 0; crmCalls.length = 0
  assert.equal((await est({ first: 'Lee', email: 'crm.down@example.com', address: '1 Test St, Ottawa K2S 1A1', phone: '613-555-6767', want: 'new' }, '10.50.0.12')).status, 200)
  const warn = await waitFor(() => calls.find((c) => c.u === '/smtp/email' && (c.body.tags || []).includes('crm-failed')), 6000)
  crmFail = false
  assert.ok(warn, 'heads-up email'); assert.equal(warn.body.subject, 'Not saved in the CRM: Lee'); assert.match(warn.body.htmlContent, /crm\.down@example\.com/); assert.match(warn.body.htmlContent, /613-555-6767/); assert.match(warn.body.htmlContent, /CRM answered 500: database down/)
  assert.equal(crmCalls.length, 2, 'one retry on a 5xx'); assert.equal(crmCalls[0].body.external_id, crmCalls[1].body.external_id, 'retry keeps the same external_id')
  assert.ok(calls.some((c) => (c.body?.tags || []).includes('property-insights-estimate-alert')), 'the lead alert still went out')
})
await t('CRM: the site estimate form sends one CRM lead with service, city, postal code, how they heard and the extra answers in details', async () => {
  calls.length = 0; crmCalls.length = 0
  const fd = new FormData()
  for (const [k, v] of Object.entries({ name: 'Sam Test', email: 'sam.form@example.com', phone: '613-555-2020', area: 'Stittsville K2S 1B8', service: 'Composite deck', form: 'residential', size: '16x20', budget: '$40k to $60k', timeline: 'Spring 2027', message: 'Two levels please', lead_source: 'Google Search', contact_method: 'Phone', page: '/decks', attribution: JSON.stringify({ calculator_price: '$38,000 to $46,000', last_utm_source: 'google' }) })) fd.set(k, v)
  const r = await fetch(LBASE + '/api/lead', { method: 'POST', headers: { 'x-real-ip': '10.50.3.1' }, body: fd })
  assert.equal(r.status, 200, await r.text())
  const rq = await waitFor(() => crmCalls.find((c) => c.body.email === 'sam.form@example.com'))
  assert.ok(rq); const L = rq.body
  assert.equal(L.service, 'Composite deck'); assert.equal(L.city, 'Stittsville K2S 1B8'); assert.equal(L.postal_code, 'K2S 1B8'); assert.equal(L.address, ''); assert.equal(L.heard_about, 'Google Search'); assert.equal(L.message, 'Two levels please')
  assert.equal(L.details.size, '16x20'); assert.equal(L.details.budget, '$40k to $60k'); assert.equal(L.details.form, 'residential'); assert.equal(L.details.calculator_price, '$38,000 to $46,000'); assert.equal(L.details.tracking.last_utm_source, 'google')
  assert.ok(calls.find((c) => c.u === '/smtp/email' && (c.body.tags || []).includes('website-lead')), 'office email kept')
  assert.ok(await waitFor(() => calls.find((c) => c.u === '/smtp/email' && (c.body.tags || []).includes('lead-confirmation'))), 'customer confirmation kept')
  const h = await (await fetch(LBASE + '/api/health')).json(); assert.equal(h.crm.configured, true); assert.ok(h.crm.lastSaved); assert.equal(h.jobber, undefined)
  assert.equal((await fetch(LBASE + '/api/jobber/connect')).status === 200, false, 'Jobber connect page is gone')
})
await t('Careers: application emails charbel@ with resume and photos, applicant gets a note, nothing reaches the CRM; bad input refused', async () => {
  calls.length = 0; crmCalls.length = 0
  const fd = new FormData()
  for (const [k, v] of Object.entries({ name: 'Jordan Framer', phone: '613-555-3030', email: 'jordan.apply@example.com', area: 'Kanata', experience: '3 to 5 years', composite: 'Some', availability: 'Full-time', start: 'Right away', english: 'Yes', team: 'Yes', licence: 'Yes', transport: 'Yes', heights: 'No', eligible: 'Yes', tools: 'Yes', strength: 'Both', pay: '$32/hour', lead: 'Yes', boots: 'Yes', portfolio: 'https://instagram.com/x', about: 'Framed 40 decks last season.' })) fd.set(k, v)
  fd.append('roles', 'Deck Carpenter'); fd.append('roles', 'Labourer / Helper'); fd.append('roles', 'Astronaut')
  fd.set('resume', new Blob([Buffer.from('%PDF-1.4 test')], { type: 'application/pdf' }), 'jordan-resume.pdf')
  fd.append('photos', new Blob([Buffer.alloc(500, 1)], { type: 'image/jpeg' }), 'deck1.jpg')
  fd.append('photos', new Blob([Buffer.alloc(50, 1)], { type: 'application/x-msdownload' }), 'virus.exe')
  const r = await fetch(LBASE + '/api/careers', { method: 'POST', headers: { 'x-real-ip': '10.60.0.1' }, body: fd })
  assert.equal(r.status, 200, await r.text())
  const m = calls.find((c) => c.u === '/smtp/email' && (c.body.tags || []).includes('careers'))
  assert.ok(m, 'application email'); assert.deepEqual(m.body.to, [{ email: 'charbel@ottawadeckpro.ca' }]); assert.equal(m.body.subject, 'Job application: Deck Carpenter, Labourer / Helper: Jordan Framer'); assert.match(m.body.htmlContent, /Strongest at/); assert.match(m.body.htmlContent, /Pay expectation/); assert.match(m.body.htmlContent, /\$32\/hour/); assert.match(m.body.htmlContent, /led a crew/); assert.doesNotMatch(m.body.htmlContent, /Link to their work/); assert.equal(m.body.replyTo.email, 'jordan.apply@example.com')
  assert.deepEqual(m.body.attachment.map((a) => a.name), ['jordan-resume.pdf', 'deck1.jpg']); assert.match(m.body.htmlContent, /1 skipped/); assert.match(m.body.htmlContent, /Working at Heights certificate/); assert.match(m.body.htmlContent, /Own carpentry tools/); assert.ok(!/Astronaut/.test(m.body.htmlContent))
  assert.ok(await waitFor(() => calls.find((c) => (c.body?.tags || []).includes('careers-confirmation') && c.body.to[0].email === 'jordan.apply@example.com')), 'applicant note')
  await sleep(300); assert.equal(crmCalls.length, 0, 'never a CRM lead'); assert.ok(!calls.some((c) => c.u.startsWith('/contacts')), 'never added to a Brevo list')
  const bad = new FormData(); bad.set('name', 'X'); bad.set('email', 'x@example.com'); bad.set('phone', '613-555-1111'); bad.set('area', 'Ottawa')
  assert.equal((await fetch(LBASE + '/api/careers', { method: 'POST', headers: { 'x-real-ip': '10.60.0.2' }, body: bad })).status, 400, 'no role')
  calls.length = 0; const hp = new FormData(); hp.set('company_website', 'spam'); hp.set('roles', 'Deck Carpenter')
  assert.equal((await fetch(LBASE + '/api/careers', { method: 'POST', headers: { 'x-real-ip': '10.60.0.3' }, body: hp })).status, 200); await sleep(200); assert.equal(calls.length, 0, 'honeypot sends nothing')
})
await t('Estimate: phone and choice required; nothing reaches the CRM or email when invalid', async () => {
  calls.length = 0; crmCalls.length = 0
  assert.equal((await est({ first: 'Pat', email: 'pat@example.com', address: '1 Test St', phone: '123', want: 'new' }, '10.50.0.5')).status, 400)
  assert.equal((await est({ first: 'Pat', email: 'pat@example.com', address: '1 Test St', phone: '613-555-9999', want: 'pool' }, '10.50.0.5')).status, 400)
  await sleep(200); assert.equal(calls.length, 0); assert.equal(crmCalls.length, 0)
})
await t('Estimate: Brevo PI_LAST_SOURCE=property_insights_estimate only for consented, not blocklisted contacts; no list or status changes', async () => {
  for (const [email, expect] of [['consented@example.com', true], ['existing@example.com', false], ['blockedc@example.com', false], ['nobody@example.com', false]]) {
    calls.length = 0
    assert.equal((await est({ first: 'Kim', email, address: '1 Test St, Ottawa', phone: '613-555-7878', want: 'repair' }, '10.50.1.' + email.length)).status, 200)
    await sleep(400)
    const put = calls.find((c) => c.m === 'PUT')
    if (expect) { assert.ok(put, email); assert.deepEqual(Object.keys(put.body), ['attributes']); assert.equal(put.body.attributes.PI_LAST_SOURCE, 'property_insights_estimate'); assert.match(put.body.attributes.PI_LAST_SOURCE_AT, /^\d{4}-\d{2}-\d{2}$/) }
    else assert.ok(!put, email + ' must not be updated')
    assert.ok(!calls.some((c) => c.m === 'POST' && c.u.startsWith('/contacts')), 'never creates contacts')
  }
})
await t('Estimate: unlocking or downloading a report never creates a CRM lead', async () => {
  crmCalls.length = 0
  const r = await liveUnlock('10 Testdeck Cres', { email: 'just.reading@example.com', consent: true }, '10.50.0.6')
  await fetch(LBASE + '/api/property/pdf', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.50.0.6' }, body: JSON.stringify({ r: r.reportLink }) }).then((x) => x.arrayBuffer())
  await sleep(300); assert.equal(crmCalls.length, 0)
})
await t('Estimate: PDF links to the homeowner\'s own pre-filled form (token only for the same property)', async () => {
  const r = await liveUnlock('10 Testdeck Cres', { email: 'pdf.book@example.com', consent: false }, '10.50.0.7')
  const pdf = Buffer.from(await (await fetch(LBASE + '/api/property/pdf', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.50.0.7' }, body: JSON.stringify({ r: r.reportLink, e: r.estimateToken }) })).arrayBuffer()).toString('latin1')
  assert.ok(pdf.includes('/property-insights?e=' + r.estimateToken), 'book link in PDF'); assert.ok(!pdf.includes('pdf.book@example.com'))
  const other = await liveUnlock('20 Testmulti Ave', { email: 'pdf.other@example.com', consent: false }, '10.50.0.8')
  const pdf2 = Buffer.from(await (await fetch(LBASE + '/api/property/pdf', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.50.0.8' }, body: JSON.stringify({ r: other.reportLink, e: r.estimateToken }) })).arrayBuffer()).toString('latin1')
  assert.ok(!pdf2.includes('?e=' + r.estimateToken), 'token for another property is ignored')
})
await t('Page source: a report started from an SEO page box saves PI_LAST_SOURCE=property_insights:<page> and shows it in the alert; junk is cleaned', async () => {
  calls.length = 0
  await liveUnlock('20 Testmulti Ave', { email: 'from.box@example.com', consent: false, attribution: { pi_src: 'deck-replacement-ottawa' } }, '10.20.2.1')
  const c = calls.find((x) => x.m === 'POST' && x.u === '/contacts'); assert.equal(c.body.attributes.PI_LAST_SOURCE, 'property_insights:deck-replacement-ottawa')
  const [al] = await waitAlert(); assert.match(al.body.textContent, /Started from: Property Insights box on the deck-replacement-ottawa page/)
  calls.length = 0
  await liveUnlock('20 Testmulti Ave', { email: 'from.box2@example.com', consent: false, attribution: { pi_src: '<script>Post/Deck Cost!' } }, '10.20.2.2')
  const c2 = calls.find((x) => x.m === 'POST' && x.u === '/contacts'); assert.equal(c2.body.attributes.PI_LAST_SOURCE, 'property_insights:scriptpostdeckcost')
  calls.length = 0
  await liveUnlock('20 Testmulti Ave', { email: 'from.tool@example.com', consent: false }, '10.20.2.3')
  const c3 = calls.find((x) => x.m === 'POST' && x.u === '/contacts'); assert.equal(c3.body.attributes.PI_LAST_SOURCE, 'property_insights')
  const [al3] = await waitAlert(); assert.match(al3.body.textContent, /Started from: Property Insights page/)
})
await t('Brevo 6-month list: no box ticked means the 6-month list only (PI_IMPLIED_AT + opt-in token), never the express list or consent', async () => {
  calls.length = 0
  await liveUnlock('20 Testmulti Ave', { email: 'noconsent@example.com', consent: false }, '10.20.0.3')
  const mail = homeMails().find((m) => m.body.to[0].email === 'noconsent@example.com'); assert.ok(mail); assert.match(mail.body.htmlContent, /up to 6 months/); assert.ok(mail.body.headers['List-Unsubscribe'])
  const c = calls.find((x) => x.m === 'POST' && x.u === '/contacts'); assert.ok(c, 'contact created')
  assert.deepEqual(c.body.listIds, [43]); const a = c.body.attributes
  assert.match(a.PI_IMPLIED_AT, /^\d{4}-\d{2}-\d{2}$/); assert.ok(a.PI_OPTIN_TOKEN); assert.equal(a.PI_CONSENT, undefined); assert.equal(a.PI_CONSENT_AT, undefined)
  assert.doesNotMatch(Buffer.from(a.PI_OPTIN_TOKEN, 'base64url').toString('latin1'), /noconsent|example\.com/)
})
await t('Brevo 6-month list: already on it keeps the original PI_IMPLIED_AT; unsubscribed from it is not re-added; blocklisted is skipped', async () => {
  calls.length = 0
  await liveUnlock('20 Testmulti Ave', { email: 'implied@example.com', consent: false }, '10.20.1.1')
  let u = calls.find((x) => x.m === 'PUT'); assert.ok(u); assert.equal(u.body.listIds, undefined); assert.equal(u.body.attributes.PI_IMPLIED_AT, undefined); assert.equal(u.body.attributes.PI_OPTIN_TOKEN, undefined)
  calls.length = 0
  await liveUnlock('20 Testmulti Ave', { email: 'unsub43@example.com', consent: false }, '10.20.1.2')
  u = calls.find((x) => x.m === 'PUT'); assert.ok(u); assert.equal(u.body.listIds, undefined); assert.equal(u.body.attributes.PI_IMPLIED_AT, undefined); assert.equal(u.body.emailBlacklisted, undefined)
  calls.length = 0
  await liveUnlock('20 Testmulti Ave', { email: 'blocked@example.com', consent: false }, '10.20.1.3')
  assert.ok(!calls.some((x) => x.m === 'PUT' || (x.m === 'POST' && x.u === '/contacts')), 'no contact write')
})
// tokens signed with the live server's secret (it derives it from BREVO_API_KEY when PI_SECRET is unset)
const liveProperty = async () => { const save = { k: process.env.BREVO_API_KEY, s: process.env.PI_SECRET }; process.env.BREVO_API_KEY = 'xkeysib-test'; delete process.env.PI_SECRET
  try { return await import(pathToFileURL(path.join(ROOT, 'server/property.mjs')).href + '?live-secret') } finally { if (save.k === undefined) delete process.env.BREVO_API_KEY; else process.env.BREVO_API_KEY = save.k; if (save.s !== undefined) process.env.PI_SECRET = save.s } }
const keepTips = (t, method = 'GET') => fetch(LBASE + '/api/property/keep-tips?t=' + encodeURIComponent(t), { method, headers: { 'x-real-ip': '10.20.1.' + Math.floor(Math.random() * 200) } })
await t('Keep getting deck tips: opening the link shows one button and changes nothing', async () => {
  calls.length = 0
  await liveUnlock('20 Testmulti Ave', { email: 'implied.new@example.com', consent: false }, '10.20.1.4')
  const tok = calls.find((x) => x.m === 'POST' && x.u === '/contacts').body.attributes.PI_OPTIN_TOKEN
  calls.length = 0
  const g = await keepTips(tok); const gh = await g.text()
  assert.equal(g.status, 200); assert.match(gh, /Yes, keep me on the list/); assert.match(gh, /method="post"/); assert.match(gh, /noindex/); assert.doesNotMatch(gh, /implied\.new/)
  await sleep(200); assert.equal(calls.length, 0, 'no Brevo call on open')
})
await t('Keep getting deck tips: the tap moves a 6-month contact to the express list (PI_CONSENT_AT), off the 6-month list; never unsubscribes', async () => {
  const { makeOptinToken } = await liveProperty()
  calls.length = 0
  const r = await keepTips(makeOptinToken('implied.optin@example.com'), 'POST'); const h = await r.text()
  assert.equal(r.status, 200); assert.match(h, /Thanks, you(&#39;|')re in/)
  const u = calls.find((x) => x.m === 'PUT'); assert.ok(u)
  assert.deepEqual(u.body.listIds, [42]); assert.deepEqual(u.body.unlinkListIds, [43]); assert.equal(u.body.emailBlacklisted, undefined)
  assert.equal(u.body.attributes.PI_CONSENT, true); assert.match(u.body.attributes.PI_CONSENT_AT, /^\d{4}-\d{2}-\d{2}$/); assert.equal(u.body.attributes.PI_CONSENT_VERSION, 'pi-optin-link-2026-12-06')
  // not on the 6-month list: added to the express list, no unlink
  calls.length = 0; await keepTips(makeOptinToken('existing@example.com'), 'POST')
  const u2 = calls.find((x) => x.m === 'PUT'); assert.deepEqual(u2.body.listIds, [42]); assert.equal(u2.body.unlinkListIds, undefined)
})
await t('Keep getting deck tips: blocklisted contacts are not changed; tampered or foreign tokens are refused', async () => {
  const { makeOptinToken } = await liveProperty()
  calls.length = 0
  const b = await keepTips(makeOptinToken('blocked@example.com'), 'POST'); assert.match(await b.text(), /unsubscribed from all our emails/)
  assert.ok(!calls.some((x) => x.m === 'PUT' || x.m === 'POST'), 'no write for blocklisted')
  const good = makeOptinToken('existing@example.com'); const bad = good.slice(0, -3) + (good.endsWith('AAA') ? 'BBB' : 'AAA')
  calls.length = 0
  assert.equal((await keepTips(bad, 'POST')).status, 400); assert.equal((await keepTips('existing@example.com', 'POST')).status, 400)
  const other = (await import(pathToFileURL(path.join(ROOT, 'server/property.mjs')).href + '?other-secret')).makeOptinToken('existing@example.com')
  assert.equal((await keepTips(other, 'POST')).status, 400); assert.equal(calls.length, 0)
})
await t('6-month cleanup: removes only contacts past 6 months without express consent, from the 6-month list only; logs ids, not emails', async () => {
  const { sixMonthsBefore } = await liveProperty()
  assert.equal(sixMonthsBefore('2026-12-06'), '2026-06-06'); assert.equal(sixMonthsBefore('2026-08-31'), '2026-02-28'); assert.equal(sixMonthsBefore('2027-03-15'), '2026-09-15')
  calls.length = 0
  const out = await new Promise((res) => { let o = ''; const c = spawn('node', ['--input-type=module', '-e', `import(${JSON.stringify(pathToFileURL(path.join(ROOT, 'server/property.mjs')).href)}).then((m) => m.cleanupImplied('2026-12-06')).then((r) => console.log('RESULT', JSON.stringify(r)))`], { env: { ...process.env, PI_DB: path.join(ROOT, 'tests/property-insights/fixture.json.gz'), PI_REPORT_EMAIL: 'live', PI_BREVO_LIST_ID: '42', PI_IMPLIED_LIST_ID: '43', BREVO_API_KEY: 'xkeysib-test', BREVO_BASE: 'http://127.0.0.1:3998' } }); c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (o += d)); c.on('close', () => res(o)) })
  const res = JSON.parse(out.split('RESULT ')[1]); assert.deepEqual(res.removed, [1, 5]); assert.equal(res.checked, 6)
  const rm = calls.filter((x) => x.u.includes('/remove')); assert.equal(rm.length, 1); assert.equal(rm[0].u, '/contacts/lists/43/contacts/remove'); assert.deepEqual(rm[0].body, { ids: [1, 5] })
  assert.ok(!calls.some((x) => x.u.includes('/lists/42') || x.m === 'PUT' || x.m === 'DELETE'), 'never touches the express list or contact status')
  assert.match(out, /removed 2/); assert.doesNotMatch(out, /@example\.com/)
})
await t('cap: the owner gets one "possible realtor" alert, the first time only', async () => {
  for (const [i, street] of ['10 Testdeck Cres', '20 Testmulti Ave', '40 Testpool Dr'].entries()) { const r = await liveUnlock(street, { email: 'agent@example.com' }, `10.30.0.${i + 1}`); assert.ok(r.ok, JSON.stringify(r)) }
  calls.length = 0
  const b1 = await liveUnlock('50 Testreno Way', { email: 'agent@example.com' }, '10.30.0.9'); assert.equal(b1.code, 'cap')
  const b2 = await liveUnlock('60 Testloop Circle', { email: 'agent+x@example.com' }, '10.30.0.10'); assert.equal(b2.code, 'cap')
  await sleep(500)
  const caps = calls.filter((x) => x.u === '/smtp/email' && /Possible realtor/.test(x.body.subject))
  assert.equal(caps.length, 1, 'one alert'); assert.deepEqual(caps[0].body.to.map((x) => x.email), ['alerts@example.test', 'owner@example.test']); assert.equal(caps[0].body.replyTo.email, 'agent@example.com')
  assert.match(caps[0].body.htmlContent, /pulled reports for 3 properties/); assert.doesNotMatch(caps[0].body.subject + caps[0].body.htmlContent, /[—–]/)
  assert.ok(!calls.some((x) => x.u === '/smtp/email' && /Property Report/.test(x.body.subject || '')), 'no report email or lead alert when blocked')
})
await t('cap: stored on disk as fingerprints only, survives a restart, expires after 12 months, fails open, PI_CAP_MAX=0 turns it off', async () => {
  const dir = fs.mkdtempSync('/tmp/pi-cap-'), file = path.join(dir, 'pi-caps.json')
  const run = (code, env = {}) => new Promise((res) => { let o = ''; const c = spawn('node', ['--input-type=module', '-e', `const m = await import(${JSON.stringify(pathToFileURL(path.join(ROOT, 'server/property.mjs')).href)}); ${code}; process.exit(0)`], { env: { ...process.env, PI_SECRET: 'cap-test', PI_DB: path.join(ROOT, 'tests/property-insights/fixture.json.gz'), ...env } }); c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (o += d)); c.on('close', () => res(o)) })
  const out1 = await run(`console.log('R', ['k1','k2','k3','k4'].map((k) => m.capCheck('Realtor@Example.com', k).ok).join(','))`, { PI_CAP_FILE: file })
  assert.match(out1, /R true,true,true,false/)
  const raw = fs.readFileSync(file, 'utf8'); assert.doesNotMatch(raw, /realtor|example|k1/i)
  const out2 = await run(`console.log('R', m.capCheck('realtor@example.com', 'k5').ok, m.capCheck('realtor@example.com', 'k2').ok, m.capCheck('realtor@example.com', 'k6', { now: Date.now() + m.CAP_YEAR + 86400000 }).ok)`, { PI_CAP_FILE: file })
  assert.match(out2, /R false true true/)
  const out3 = await run(`console.log('R', ['a','b','c','d'].map((k) => m.capCheck('x@example.com', k).ok).join(','))`, { PI_CAP_FILE: '/dev/null/nope/pi-caps.json' })
  assert.match(out3, /R true,true,true,false/, 'unwritable storage: cap still works in memory and never throws')
  const out4 = await run(`console.log('R', ['a','b','c','d','e'].map((k) => m.capCheck('y@example.com', k).ok).join(','))`, { PI_CAP_MAX: '0' })
  assert.match(out4, /R true,true,true,true,true/)
  const out5 = await run(`console.log('R', m.normEmail(' J.O.H.N+tag@GoogleMail.com '), m.normEmail('a.b+c@outlook.com'))`)
  assert.match(out5, /R john@gmail\.com a\.b@outlook\.com/)
})
live.kill(); mock.close()

srv.kill()
const fails = results.filter((r) => r[0] === 'FAIL')
for (const r of results) console.log(r.join(' | '))
console.log(`\n${results.length - fails.length}/${results.length} passed`)
process.exit(fails.length ? 1 : 0)
