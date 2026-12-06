// Property Insights PDF report: a real, server-generated, one-click download (pdfkit, no browser printing).
// Brand: transparent ODP logo on light backgrounds only, Manrope + Inter, site colours. Project photos only on the final page.
// Content: only what we have. Permit facts come from the server database; homeowner answers (condition check, calculator,
// backyard direction, edited assumptions) are labelled as the homeowner's. Nothing is estimated about the property.
// Privacy: no contractor, applicant or owner names, permit numbers or declared values exist in the data used here.
import PDFDocument from 'pdfkit'
import fs from 'node:fs'
import path from 'node:path'

const HERE = path.dirname(new URL(import.meta.url).pathname)
const find = (...c) => c.map((x) => path.join(HERE, x)).find((x) => fs.existsSync(x))
const readJson = (...c) => { const f = find(...c); return f ? JSON.parse(fs.readFileSync(f, 'utf8')) : {} }
const FONT = (f) => find('fonts/' + f)
const ASSET = (f) => find('report-assets/' + f)
const PRICING = readJson('pricing.json', '../content/collections/pricing.json')
const OWN = readJson('ownership.json', '../content/collections/ownership.json')
const G = readJson('pi-guidance.json', '../content/collections/pi-guidance.json')
const SITE = 'https://www.ottawadeckpro.ca'
const C = { ink: '#20252A', char: '#121614', green: '#7CBC42', greenD: '#3E7A1F', greenL: '#9DD45F', ivory: '#F7F5F0', sand: '#ECE7DD', muted: '#6b6f6c', line: '#E3DFD5', amber: '#C98B2B', red: '#B42318', paleG: '#F2F7EC', warnBg: '#FFF1E0' }
const MAT = ['pt', 'cedar', 'composite', 'pvc']
const MAT_LABEL = { pt: 'Pressure-treated', cedar: 'Cedar', composite: 'Composite', pvc: 'PVC' }
const MAT_NOTE = { pt: 'Lowest upfront cost. Needs regular staining or sealing.', cedar: 'Natural wood look. Needs regular finishing.', composite: 'No staining or sealing. Capped boards resist fading and stains.', pvc: 'All-synthetic boards. Lightest and most moisture resistant.' }
const REC_TITLE = { maintenance: 'Maintenance', repairs: 'Repairs', resurfacing: 'Resurfacing', replacement: 'Replacement', new_build: 'New deck construction' }
const REC_TEXT = {
  maintenance: 'Your answers point to mostly cosmetic wear. Keep the deck clean, refinish wood on schedule and look over railings, stairs and connections every spring.',
  repairs: 'Your answers point to wear in specific areas. A professional assessment will tell you whether targeted repairs are the right fix.',
  resurfacing: 'New boards and railings on your existing frame can give you a new deck surface for less than a full rebuild. The framing, footings, connections and structure must be professionally assessed first.',
  replacement: 'Your answers point to substantial wear, structural concerns or a new design. The best next steps are an on-site professional assessment and preliminary replacement pricing.',
  new_build: 'Start with a size and material for preliminary pricing, then a complimentary design consultation with a 2D layout and 3D renderings.',
}
const BAND = {
  recent: 'A newer deck usually needs routine care: cleaning, keeping debris off the boards and a yearly look at railings and stairs.',
  established: 'At this point, wood decks usually need regular refinishing, and fasteners, railings and stair treads are worth a closer look each spring.',
  mature: 'Decks of this age often show wear in boards, railings and stairs. A condition check tells you whether maintenance, resurfacing or replacement makes the most sense.',
  older: 'If this is the original deck, it is worth a professional look at the framing, footings and ledger connection, along with the boards and railings.',
}
const money = (n) => '$' + (Math.round(n / 100) * 100).toLocaleString('en-CA')
const titleCase = (s) => String(s || '').toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\bUnit\b/, 'unit').replace(/\b([NSEW])$/, (m) => m.toUpperCase())

// ---------- sun (same equations as the page; only used when the homeowner chose a backyard direction) ----------
const R = Math.PI / 180
function sunPos(t, lat, lon) {
  const dd = t / 86400000 - 10957.5, g = (357.529 + 0.98560028 * dd) * R, q = 280.459 + 0.98564736 * dd
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * R, e = (23.439 - 0.00000036 * dd) * R
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L))
  const H = (((18.697374558 + 24.06570982441908 * dd) % 24) * 15 + lon) * R - ra, la = lat * R
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H))
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(H))
  return { alt: alt / R, az: (az / R + 360) % 360 }
}
const DIRS = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 }
const DIR_NAME = { N: 'north', NE: 'northeast', E: 'east', SE: 'southeast', S: 'south', SW: 'southwest', W: 'west', NW: 'northwest' }
const compass8 = (az) => ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(az / 45) % 8]
const tfmt = (t) => new Date(t).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Toronto' }).replace(/\.$/, '')
function solar(facing, lat = 45.4215, lon = -75.6972) {
  return [['Spring equinox', 2027, 2, 20, 4], ['Summer solstice', 2027, 5, 21, 4], ['Fall equinox', 2027, 8, 22, 4], ['Winter solstice', 2027, 11, 21, 5]].map(([label, y, mo, d, off]) => {
    const start = Date.UTC(y, mo, d, off, 0); let rise = null, set = null, yard = 0, noon = -90
    for (let m = 0; m < 1440; m += 2) { const t = start + m * 60000, p = sunPos(t, lat, lon); if (p.alt > -0.833) { if (!rise) rise = { t, az: p.az }; set = { t, az: p.az } } if (p.alt > noon) noon = p.alt; if (p.alt > 0 && Math.abs(((p.az - facing + 540) % 360) - 180) < 90) yard += 2 }
    return { label, rise, set, daylight: (set.t - rise.t) / 3600000, yard: yard / 60, noon }
  })
}

// ---------- recommendations (same rules as the page) ----------
function recs(result, a, sun) {
  const sc = {}, add = (k, v) => (sc[k] = (sc[k] || 0) + v), dk = result?.deck
  const cats = new Set((result?.events || []).filter((e) => !e.superseded).flatMap((e) => [e.category, ...(e.also || [])]))
  add('lighting', 2); add('railings', 1); add('composite', 2)
  if (dk?.found && !dk.removed) { if (dk.yearsSince >= 10) { add('resurface', 3); add('composite', 2); add('railings', 2) } else { add('lighting', 2); add('privacy', 1) } if (['upper', 'multi'].includes(dk.details?.level)) { add('multilevel', 3); add('railings', 2) } }
  if (a) { if (a.result === 'resurfacing') add('resurface', 4); if (a.result === 'replacement') { add('composite', 3); add('multilevel', 1) } if (a.result === 'new_build') { add('composite', 2); add('multilevel', 1) } if (/railing/i.test((a.reasons || []).join(' '))) add('railings', 3) }
  if (cats.has('pool') || cats.has('Swimming pool') || cats.has('hot_tub')) { add('pool', 6); add('privacy', 2) }
  if (sun && sun[1].yard >= 9) { add('covered', 4); add('privacy', 1) }
  if (sun && sun[1].yard < 5) add('composite', 2)
  if (/Townhouse|Semi/.test(result?.buildingType || '')) add('privacy', 3)
  add('kitchen', 1); add('covered', 1)
  return Object.keys(sc).sort((x, y) => sc[y] - sc[x]).slice(0, 5).concat(['wellness'])
}


// ---------- cost of ownership as a range (same model as assets/property-insights-plan.js) ----------
// Low: low build price, cheaper stain at the longer interval. High: high build price, dearer stain at the shorter interval.
export function costRows(area, years, withRe, assume) {
  const prices = Object.fromEntries((PRICING.materials || []).map((m) => [m.id, m]))
  return MAT.map((id) => {
    const m = prices[id] || { low: 0, high: 0 }, a = { ...(OWN.materials || {})[id], ...(assume?.[id] || {}) }
    const ev = a.stainEveryYears || [0, 0], st = a.stainPerSqFt || [0, 0], prep = a.prepPerSqFt || 0, pct = (a.repairsPctYear || 0) / 100
    const build = [area * m.low, area * m.high], n = [ev[1] > 0 ? Math.floor(years / ev[1]) : 0, ev[0] > 0 ? Math.floor(years / ev[0]) : 0]
    const stain = [n[0] * area * (st[0] + prep), n[1] * area * (st[1] + prep)], clean = years * area * (a.cleanPerSqFtYear || 0)
    const upkeep = [clean + years * build[0] * pct, clean + years * build[1] * pct]
    const repl = withRe && a.lifespan && a.lifespan[0] < years ? build : [0, 0]
    return { id, a, build, stain, upkeep, repl, restains: n, total: [0, 1].map((k) => build[k] + stain[k] + upkeep[k] + repl[k]), life: a.lifespan }
  })
}
const range = (v) => (Math.round(v[0] / 100) === Math.round(v[1] / 100) ? money(v[0]) : `${money(v[0])} to ${money(v[1])}`)

/** Builds the PDF and resolves with a Buffer. `result` is the server's own public result (or null for the planning guide).
 *  `map` is an optional aerial view of the address from server/map.mjs (never stored). */
export function buildReportPdf({ result = null, first = '', assessment = null, calc = null, facing = null, area = null, assume = null, years = 20, withReplace = true, map = null, book = null, now = new Date() }) {
  // book: { url, qr } the homeowner's own pre-filled estimate form (opaque token in the URL) and its QR code; else the general form
  const bookUrl = book?.url || SITE + '/property-insights?utm_source=report&utm_medium=pdf&utm_campaign=property_insights_2027#book'
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'LETTER', margins: { top: 66, bottom: 56, left: 40, right: 40 }, bufferPages: true, autoFirstPage: false, info: { Title: 'Ottawa Deck Pro: Personalized Property & Outdoor Living Report', Author: 'Ottawa Deck Pro', Subject: 'Property Insights report', Keywords: 'Ottawa deck, property report, deck age' } })
    const chunks = []; doc.on('data', (c) => chunks.push(c)); doc.on('end', () => resolve(Buffer.concat(chunks))); doc.on('error', reject)
    doc.registerFont('H', FONT('manrope-latin-800-normal.woff')); doc.registerFont('H7', FONT('manrope-latin-700-normal.woff'))
    doc.registerFont('B', FONT('Inter-Regular.otf')); doc.registerFont('BM', FONT('Inter-Medium.otf')); doc.registerFont('BS', FONT('Inter-SemiBold.otf'))
    const W = 612, H = 792, L = 40, CW = W - 80, TOP = 66, BOTTOM = H - 56
    const logo = ASSET('logo.png'), img = (k) => ASSET(k + '.jpg')
    const dk = result?.deck, events = result?.events || [], hasDeck = !!(dk?.found && !dk.removed)
    const dateStr = now.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Toronto' })
    const addr = result ? titleCase(result.address) : ''
    const mat = assessment?.material && MAT.includes(assessment.material) ? assessment.material : null
    let pageTitle = ''

    // ---------- building blocks ----------
    const header = () => {
      doc.rect(0, 0, W, 46).fill(C.ivory); doc.rect(0, 46, W, 2).fill(C.green)
      doc.image(logo, L, 8, { width: 30, height: 30 })
      doc.font('H').fontSize(9.5).fillColor(C.char).text('OTTAWA DECK PRO', L + 38, 13, { characterSpacing: 1.6, lineBreak: false })
      doc.font('BM').fontSize(7.5).fillColor(C.muted).text(result ? `PROPERTY REPORT · ${addr.toUpperCase()}` : 'DECK PLANNING GUIDE', L + 38, 26, { characterSpacing: 0.8, lineBreak: false, width: 300, ellipsis: true })
      doc.font('BS').fontSize(8).fillColor(C.greenD).text(pageTitle.toUpperCase(), L, 19, { width: CW, align: 'right', characterSpacing: 1.2, lineBreak: false })
      doc.x = L; doc.y = TOP
    }
    const newPage = (title) => { pageTitle = title; doc.addPage(); header() }
    const need = (h) => { if (doc.y + h > BOTTOM) { doc.addPage(); header() } }
    const kick = (t, x, y, color = C.greenD, size = 7.5) => doc.font('BS').fontSize(size).fillColor(color).text(t.toUpperCase(), x, y, { characterSpacing: 1.3, lineBreak: false })
    const sec = (k, t, sub, room = 90) => {
      need(room); const y = doc.y
      kick(k, L, y); doc.font('H').fontSize(16).fillColor(C.char).text(t, L, y + 11, { width: CW })
      if (sub) doc.font('B').fontSize(8.5).fillColor(C.muted).text(sub, L, doc.y + 1, { width: CW, lineGap: 1 })
      doc.y += 8
    }
    const p = (t, o = {}) => { doc.font(o.font || 'B').fontSize(o.size || 9.5).fillColor(o.color || C.ink); const w = o.width || CW; need(doc.heightOfString(t, { width: w }) + 4); doc.text(t, o.x ?? L, doc.y, { width: w, lineGap: 1.8, ...(o.link ? { link: o.link, underline: !!o.underline } : {}) }); doc.y += (o.after ?? 5) }
    const dotList = (items, x, y, w, o = {}) => { let yy = y; items.forEach((t) => { doc.font('B').fontSize(o.size || 8.8); const hh = doc.heightOfString(t, { width: w - 12, lineGap: 1 }); doc.circle(x + 3, yy + 5, 2.2).fill(o.dot || C.green); doc.fillColor(C.ink).text(t, x + 11, yy, { width: w - 12, lineGap: 1 }); yy += hh + (o.gap ?? 4) }); return yy }
    const twoCol = (items, o = {}) => { const half = Math.ceil(items.length / 2), cw = (CW - 18) / 2; doc.font('B').fontSize(o.size || 8.8); const est = Math.max(...[items.slice(0, half), items.slice(half)].map((g) => g.reduce((a, t) => a + doc.heightOfString(t, { width: cw - 12, lineGap: 1 }) + 4, 0))); need(est + 4); const y = doc.y; const y1 = dotList(items.slice(0, half), L, y, cw, o), y2 = dotList(items.slice(half), L + cw + 18, y, cw, o); doc.y = Math.max(y1, y2) + 4 }
    const yearsLabel = (n) => `${n} year${n === 1 ? '' : 's'}`

    // ---------- 1. cover: about their property ----------
    doc.addPage(); doc.page.margins.bottom = 0
    doc.rect(0, 0, W, H).fill(C.ivory)
    doc.rect(0, H - 10, W, 10).fill(C.green)
    doc.image(logo, L, 36, { width: 54, height: 54 })
    doc.font('H').fontSize(12.5).fillColor(C.char).text('OTTAWA DECK PRO', L + 64, 52, { characterSpacing: 2.2, lineBreak: false })
    doc.font('BM').fontSize(8).fillColor(C.muted).text('OUTDOOR LIVING. ELEVATED.', L + 64, 69, { characterSpacing: 2.6, lineBreak: false })
    doc.roundedRect(W - L - 150, 50, 150, 24, 12).fill(C.char); doc.font('BS').fontSize(7.5).fillColor(C.greenL).text(result ? 'PROPERTY INSIGHTS REPORT' : 'DECK PLANNING GUIDE', W - L - 150, 59, { width: 150, align: 'center', characterSpacing: 1.1, lineBreak: false })
    kick('Personalized property & outdoor living report', L, 124, C.greenD, 8.5)
    doc.font('H').fontSize(result ? (addr.length > 24 ? 30 : 38) : 32).fillColor(C.char).text(result ? addr : 'Your deck planning guide', L, 140, { width: CW, lineGap: -4 })
    doc.font('BM').fontSize(11).fillColor(C.ink).text([result?.buildingType, result?.municipality, 'Ottawa, Ontario'].filter(Boolean).join('  ·  '), L, doc.y + 6, { width: CW })
    doc.font('B').fontSize(10).fillColor(C.muted).text(`Prepared ${dateStr}${first ? ' for ' + first : ''}`, L, doc.y + 4)
    // the property itself: aerial view, or a branded graphic (never a stock or project photo)
    const my = Math.max(doc.y + 16, 236), mh = H - 52 - 20 - 64 - 22 - my
    doc.save(); doc.roundedRect(L, my, CW, mh, 18).clip()
    if (map?.tiles?.length) {
      const sc = Math.max(CW / map.w, mh / map.h), ox = L + (CW - map.w * sc) / 2, oy = my + (mh - map.h * sc) / 2
      map.tiles.forEach((t) => { try { doc.image(t.buf, ox + t.dx * sc, oy + t.dy * sc, { width: 256 * sc, height: 256 * sc }) } catch {} })
      const cx = L + CW / 2, cy = my + mh / 2
      doc.circle(cx, cy, 30).lineWidth(3).strokeColor('#ffffff').strokeOpacity(0.9).stroke(); doc.strokeOpacity(1)
      doc.circle(cx, cy, 7).fill(C.green); doc.circle(cx, cy, 7).lineWidth(2).stroke('#ffffff')
      doc.roundedRect(cx + 38, cy - 12, 98, 24, 12).fill(C.char); doc.font('BS').fontSize(8.5).fillColor('#fff').text('Your property', cx + 38, cy - 4.5, { width: 98, align: 'center', lineBreak: false })
    } else {
      doc.rect(L, my, CW, mh).fill(C.char)
      for (let r = 40; r < 420; r += 38) doc.circle(L + CW / 2, my + mh / 2, r).lineWidth(0.6).strokeColor('#2c3a2e').stroke()
      for (let a = 0; a < 360; a += 30) { const rad = (a * Math.PI) / 180; doc.moveTo(L + CW / 2, my + mh / 2).lineTo(L + CW / 2 + Math.cos(rad) * 420, my + mh / 2 + Math.sin(rad) * 420).lineWidth(0.4).strokeColor('#243026').stroke() }
      const cx = L + CW / 2, cy = my + mh / 2 - 14
      doc.circle(cx, cy, 26).fill(C.green); doc.circle(cx, cy, 9).fill(C.char)
      doc.polygon([cx - 14, cy + 20], [cx + 14, cy + 20], [cx, cy + 42]).fill(C.green)
      doc.font('H').fontSize(15).fillColor('#ffffff').text(result ? addr : 'Ottawa, Ontario', L, cy + 58, { width: CW, align: 'center' })
      doc.font('BM').fontSize(8.5).fillColor(C.greenL).text(result ? [result.municipality, 'Ottawa, Ontario'].filter(Boolean).join(' · ').toUpperCase() : 'PLAN, BUDGET AND CARE FOR YOUR DECK', L, doc.y + 4, { width: CW, align: 'center', characterSpacing: 1.6 })
    }
    doc.restore()
    if (map?.tiles?.length) doc.font('B').fontSize(6.8).fillColor(C.muted).text(map.attribution + ' Image for orientation only; it may not show recent changes.', L, my + mh + 4, { width: CW, align: 'right' })
    // facts strip: real numbers only
    const fy = my + mh + 22, fw = (CW - 18) / 4
    const facts = result ? [
      [String(events.length), events.length === 1 ? 'recorded permit' : 'recorded permits'],
      hasDeck ? [String(dk.yearsSince), `years since your deck permit (${dk.latestYear})`] : ['None', 'deck permit on record'],
      [events.length ? String(events[0].year) : 'n/a', 'earliest recorded permit'],
      [result.municipality || 'Ottawa', 'former municipality'],
    ] : [['4', 'materials compared'], ['20', 'year cost of ownership'], [String((G.checklist || []).length), 'step project checklist'], ['Free', 'complimentary estimate']]
    doc.font('BS').fontSize(8.6).fillColor(C.greenD).text('Book your free estimate: scan the code on the last page, or tap here', L, H - 30, { width: CW, align: 'center', link: bookUrl, underline: true })
    facts.forEach(([v, k], i) => { const x = L + i * (fw + 6); doc.roundedRect(x, fy, fw, 64, 12).fill(i === 1 ? C.char : '#ffffff'); doc.font('H').fontSize(v.length > 8 ? 15 : 22).fillColor(i === 1 ? C.greenL : C.char).text(v, x + 12, fy + 11, { width: fw - 24, lineBreak: false, ellipsis: true }); doc.font('BM').fontSize(7.6).fillColor(i === 1 ? '#cfd3cf' : C.muted).text(k, x + 12, fy + 40, { width: fw - 22, lineGap: 0 }) })

    // ---------- 2. their property: deck age gauge, timeline, area ----------
    if (result) {
      newPage('Your property')
      sec('Deck intelligence', hasDeck ? `Your deck permit was issued about ${yearsLabel(dk.yearsSince)} ago` : dk?.found ? `The latest deck record is a ${dk.latestActionLabel.toLowerCase()} permit (${dk.latestYear})` : 'No deck permit on record for this address', undefined, 220)
      const gy = doc.y, gw = 228, gh = 178
      doc.roundedRect(L, gy, gw, gh, 16).fill(C.char)
      if (hasDeck) {
        const cx = L + gw / 2, cy = gy + 112, r = 78, max = 25
        const pt = (v, rr) => { const a = Math.PI * (1 - Math.min(v, max) / max); return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)] }
        ;[[0, 6, C.green], [6, 12, C.greenL], [12, 20, C.amber], [20, 25, '#C4472F']].forEach(([a, b, col]) => { const [x0, y0] = pt(a + 0.15, r), [x1, y1] = pt(b - 0.15, r); doc.path(`M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`).lineWidth(13).lineCap('butt').stroke(col) })
        ;[0, 6, 12, 20, 25].forEach((v) => { const [x, y] = pt(v, r + 15); doc.font('BS').fontSize(7).fillColor('#9fa39f').text(v === 25 ? '25+' : String(v), x - 10, y - 4, { width: 20, align: 'center', lineBreak: false }) })
        const [nx, ny] = pt(dk.yearsSince, r - 20); doc.moveTo(cx, cy).lineTo(nx, ny).lineWidth(3.5).lineCap('round').stroke('#ffffff'); doc.circle(cx, cy, 6).fill('#ffffff')
        doc.font('H').fontSize(30).fillColor(C.greenL).text(String(dk.yearsSince), L, cy + 10, { width: gw, align: 'center', lineBreak: false })
        doc.font('BS').fontSize(7).fillColor('#bfc3bf').text('YEARS SINCE YOUR DECK PERMIT', L, cy + 44, { width: gw, align: 'center', characterSpacing: 1, lineBreak: false })
        kick('Deck age', L + 16, gy + 14, C.greenL)
      } else {
        kick('Deck record', L + 16, gy + 16, C.greenL)
        doc.font('H').fontSize(20).fillColor('#fff').text(dk?.found ? String(dk.latestYear) : 'No permit', L + 16, gy + 40, { width: gw - 32 })
        doc.font('B').fontSize(9).fillColor('#cfd2cf').text(dk?.found ? 'The most recent deck record here was later replaced or removed.' : 'Many low ground-level decks in Ottawa do not need a permit, and older decks may predate our records.', L + 16, doc.y + 6, { width: gw - 32, lineGap: 1.5 })
      }
      // what it means
      const rx = L + gw + 14, rw = CW - gw - 14
      doc.roundedRect(rx, gy, rw, gh, 16).fill('#ffffff'); doc.roundedRect(rx, gy, rw, gh, 16).lineWidth(0.8).stroke(C.line)
      kick('What this means', rx + 16, gy + 16)
      doc.font('B').fontSize(9.4).fillColor(C.ink).text(hasDeck ? BAND[dk.band] : 'You can still use the condition check and the cost tools in this report: they work with or without a permit record.', rx + 16, gy + 30, { width: rw - 32, lineGap: 1.6 })
      const chips = []
      if (hasDeck) { chips.push(['Permit year', String(dk.latestYear)], ['Permit type', dk.latestActionLabel]); if (dk.details?.areaSqFt) chips.push(['Recorded area', `about ${dk.details.areaSqFt} sq ft`]); if (dk.details?.level) chips.push(['Level', { ground: 'Ground level', upper: 'Upper level', multi: 'Multi-level', roof: 'Rooftop' }[dk.details.level]]); if (dk.multiple) chips.push(['Deck permits', String(dk.count)]) }
      chips.splice(3)
      let cxp = rx + 16, cyp = doc.y + 10
      chips.forEach(([k, v]) => { doc.font('H7').fontSize(10); const w = Math.max(doc.widthOfString(v), 60) + 22; if (cxp + w > rx + rw - 12) return; doc.roundedRect(cxp, cyp, w, 34, 8).fill(C.ivory); doc.font('BS').fontSize(6.6).fillColor(C.muted).text(k.toUpperCase(), cxp + 10, cyp + 6, { characterSpacing: 0.6, lineBreak: false }); doc.font('H7').fontSize(10).fillColor(C.char).text(v, cxp + 10, cyp + 17, { lineBreak: false }); cxp += w + 6 })
      doc.font('B').fontSize(7.6).fillColor(C.muted).text('Actual deck age depends on when construction was finished and whether the original deck is still there.' + (dk?.details?.areaSqFt ? ' Recorded area is the size on a deck-only permit; it may not match what was built.' : ''), rx + 16, gy + gh - 34, { width: rw - 32, lineGap: 1 })
      doc.y = gy + gh + 20

      // visual timeline
      sec('Recorded improvement timeline', `${events.length} recorded permit${events.length === 1 ? '' : 's'} at this address`, 'Recorded permits at this address, newest first.', 170)
      const t0 = 2011, t1 = Math.max(2026, ...events.map((e) => e.year || 0)), ax = L + 8, aw = CW - 16, ay = doc.y + 30
      const tx = (e) => ax + aw * (((e.date ? Number(e.date.slice(0, 4)) + (Number(e.date.slice(5, 7)) - 0.5) / 12 : e.year + 0.5) - t0) / (t1 + 1 - t0))
      const colOf = (e) => (e.category === 'deck' || (e.also || []).some((x) => /deck/i.test(x)) ? C.green : e.group === 'pool' ? '#5B8DB8' : e.group === 'outdoor' ? C.amber : '#8f969c')
      doc.roundedRect(ax, ay - 3, aw, 6, 3).fill(C.sand)
      for (let y = t0; y <= t1; y++) { const x = ax + aw * ((y - t0) / (t1 + 1 - t0)); doc.moveTo(x, ay + 5).lineTo(x, ay + 9).lineWidth(0.6).stroke('#b9b5ab'); doc.font('BS').fontSize(6.6).fillColor(C.muted).text("'" + String(y).slice(2), x - 2, ay + 11, { width: aw / (t1 + 1 - t0), lineBreak: false }) }
      const stack = {}
      events.forEach((e) => { const x = tx(e), k = Math.round(x / 9); const lvl = (stack[k] = (stack[k] || 0) + 1) - 1; const yy = ay - 12 - lvl * 11; doc.moveTo(x, ay - 3).lineTo(x, yy).lineWidth(0.6).stroke('#cfcabe'); doc.circle(x, yy, 4.6).fill(e.superseded ? '#c9c9c9' : colOf(e)); doc.circle(x, yy, 4.6).lineWidth(1).stroke('#ffffff') })
      const legend = [['Deck', C.green], ['Pool or hot tub', '#5B8DB8'], ['Outdoor structure', C.amber], ['Other home work', '#8f969c']]
      let lx = L; legend.forEach(([t, col]) => { doc.circle(lx + 4, ay + 34, 3.6).fill(col); doc.font('B').fontSize(7.5).fillColor(C.muted).text(t, lx + 11, ay + 30, { lineBreak: false }); lx += doc.widthOfString(t) + 26 })
      doc.y = ay + 48
      // event list, two columns
      const evs = events.slice().reverse(), colW = (CW - 16) / 2
      const rowH = (e) => { doc.font('BS').fontSize(8.6); return Math.max(30, doc.heightOfString(e.summary, { width: colW - 52 }) + 18) }
      for (let i = 0; i < evs.length; i += 2) {
        const pair = evs.slice(i, i + 2), hh = Math.max(...pair.map(rowH)); need(hh + 4)
        const y = doc.y
        pair.forEach((e, j) => { const x = L + j * (colW + 16); doc.roundedRect(x, y, colW, hh - 4, 8).fill(j % 2 === 0 ? '#ffffff' : '#ffffff'); doc.roundedRect(x, y, colW, hh - 4, 8).lineWidth(0.6).stroke(C.line); doc.rect(x, y + 6, 3, hh - 16).fill(e.superseded ? '#c9c9c9' : colOf(e)); doc.font('H').fontSize(11).fillColor(C.greenD).text(String(e.year || 'n/a'), x + 10, y + 7, { width: 38, lineBreak: false }); doc.font('BS').fontSize(8.6).fillColor(e.superseded ? C.muted : C.ink).text(e.summary + (e.superseded ? ' (later replaced or demolished)' : ''), x + 48, y + 6, { width: colW - 56 }); doc.font('B').fontSize(7.2).fillColor(C.muted).text([e.label, e.actionLabel, e.confidence === 'medium' ? 'description may be ambiguous' : ''].filter(Boolean).join(' · '), x + 48, doc.y + 1, { width: colW - 56, lineBreak: false, ellipsis: true }) })
        doc.y = y + hh
      }
      doc.y += 8
      // area stats
      if (result.area) {
        const A = result.area, yrs = Object.keys(A.deckByYear || {})
        sec('Your area', `Outdoor living in ${A.name}`, `Area totals only (${A.properties.toLocaleString('en-CA')} homes with recorded permits). No individual properties.`, 160)
        const by = doc.y, kw = 150
        ;[[A.deckPermits, 'deck permits'], [A.poolPermits, 'pool and hot tub permits'], [A.additionPermits, 'addition permits']].forEach(([v, k], i) => { const y = by + i * 44; doc.roundedRect(L, y, kw, 38, 8).fill(i === 0 ? C.char : C.ivory); doc.font('H').fontSize(13).fillColor(i === 0 ? C.greenL : C.char).text(Number(v).toLocaleString('en-CA'), L + 10, y + 12, { lineBreak: false }); doc.font('BM').fontSize(7.4).fillColor(i === 0 ? '#cfd3cf' : C.muted).text(k, L + 62, y + 15, { width: kw - 66, lineBreak: false }) })
        if (yrs.length) {
          const cx0 = L + kw + 20, cw0 = CW - kw - 20, chh = 104, mx = Math.max(...yrs.map((y) => A.deckByYear[y])), bw = Math.min(22, cw0 / yrs.length - 4)
          doc.font('BS').fontSize(7.4).fillColor(C.muted).text(`DECK PERMITS PER YEAR IN ${A.name.toUpperCase()}`, cx0, by - 2, { characterSpacing: 0.6, lineBreak: false })
          yrs.forEach((y, i) => { const v = A.deckByYear[y], h = (chh * v) / mx, x = cx0 + i * (cw0 / yrs.length); const mine = hasDeck && String(dk.latestYear) === y; doc.roundedRect(x, by + 14 + chh - h, bw, h, 3).fill(mine ? C.char : C.green); doc.font('B').fontSize(6.4).fillColor(C.muted).text("'" + y.slice(2), x - 2, by + 18 + chh, { width: bw + 4, align: 'center', lineBreak: false }); if (mine) doc.font('BS').fontSize(6.6).fillColor(C.char).text('Yours', x - 8, by + 4 + chh - h, { width: bw + 16, align: 'center', lineBreak: false }) })
          doc.y = by + 144
        } else doc.y = by + 144
      }
    }

    // ---------- 3. condition and care ----------
    newPage('Condition and care')
    const RES = { maintenance: 0, repairs: 1, resurfacing: 2, replacement: 3, new_build: -1 }
    if (assessment?.result && REC_TITLE[assessment.result]) {
      sec('Your condition check', `Preliminary recommendation: ${REC_TITLE[assessment.result]}`, 'Based on the answers you gave on the Property Insights page. Not a structural inspection.', 150)
      const y = doc.y; doc.font('B').fontSize(9.4); const th = doc.heightOfString(REC_TEXT[assessment.result], { width: CW - 36 })
      const reasons = (assessment.reasons || []).slice(0, 6); const hh = th + 34 + (reasons.length ? Math.ceil(reasons.length / 2) * 15 + 6 : 0)
      doc.roundedRect(L, y, CW, hh, 14).fill(C.paleG); doc.rect(L, y + 12, 4, hh - 24).fill(C.green)
      doc.font('B').fontSize(9.4).fillColor(C.ink).text(REC_TEXT[assessment.result], L + 18, y + 14, { width: CW - 36, lineGap: 1.6 })
      if (reasons.length) { kick('What you told us', L + 18, y + 22 + th, C.greenD, 6.8); reasons.forEach((r, i) => { const x = L + 18 + (i % 2) * ((CW - 36) / 2), yy = y + 34 + th + Math.floor(i / 2) * 15; doc.circle(x + 3, yy + 4.5, 2.2).fill(C.greenD); doc.font('B').fontSize(8.4).fillColor(C.ink).text(r, x + 10, yy, { width: (CW - 36) / 2 - 14, lineBreak: false, ellipsis: true }) }) }
      doc.y = y + hh + 8
      if (assessment.hazard) { const hy = doc.y; doc.roundedRect(L, hy, CW, 30, 10).fill(C.warnBg); doc.font('BS').fontSize(8.8).fillColor('#7a4100').text('Safety note: based on what you reported, avoid using the affected part of the deck until it has been professionally assessed.', L + 14, hy + 10, { width: CW - 28, lineBreak: false, ellipsis: true }); doc.y = hy + 38 }
    } else {
      sec('Your condition check', 'One minute, on the Property Insights page', undefined, 80)
      const y = doc.y; doc.roundedRect(L, y, CW, 40, 12).fill(C.paleG)
      doc.font('B').fontSize(9.2).fillColor(C.ink).text('Answer a few questions about your boards, railings, stairs and structure for a preliminary recommendation in your next report. It works with or without a permit record.', L + 16, y + 9, { width: CW - 150, lineGap: 1 })
      doc.font('BS').fontSize(9).fillColor(C.greenD).text('Take the check ↗', L + CW - 120, y + 15, { width: 104, align: 'right', link: SITE + '/property-insights#assess', underline: true }); doc.y = y + 50
    }
    // four paths, the matching one highlighted
    need(84); const py = doc.y, pw = (CW - 18) / 4, hl = assessment?.result != null ? RES[assessment.result] : -1
    ;[['Maintain', 'Cosmetic wear: clean, refinish wood on schedule, check every spring.'], ['Repair', 'Damage in specific spots on a sound frame.'], ['Resurface', 'New boards and railings on a frame confirmed sound by a professional.'], ['Replace', 'Structural concerns, widespread rot, or a new layout.']].forEach(([t, d2], i) => { const x = L + i * (pw + 6), on = i === hl; doc.roundedRect(x, py, pw, 74, 10).fill(on ? C.char : C.ivory); doc.font('H7').fontSize(10.5).fillColor(on ? C.greenL : C.char).text(t, x + 10, py + 10); doc.font('B').fontSize(7.8).fillColor(on ? '#d6d9d6' : C.ink).text(d2, x + 10, py + 27, { width: pw - 20, lineGap: 0.8 }); if (on) kick('Your result', x + 10, py + 62, C.greenL, 6.4) })
    doc.y = py + 88
    // maintenance
    sec('Care', 'Maintenance' + (mat ? ': ' + MAT_LABEL[mat] : ' by material'), mat ? 'For the decking material you told us about.' : 'Wood needs restaining; composite and PVC do not.', 110)
    if (mat) twoCol((G.care || {})[mat] || [])
    else { const y = doc.y, cw2 = (CW - 18) / 2; doc.roundedRect(L, y, cw2, 64, 10).fill(C.ivory); doc.roundedRect(L + cw2 + 18, y, cw2, 64, 10).fill(C.ivory); const wd = OWN.materials?.pt || {}, cp = OWN.materials?.composite || {}; doc.font('H7').fontSize(10).fillColor(C.char).text('Pressure-treated and cedar', L + 12, y + 10); doc.font('B').fontSize(8.4).fillColor(C.ink).text(wd.upkeepNote || '', L + 12, y + 25, { width: cw2 - 24, lineGap: 1 }); doc.font('H7').fontSize(10).fillColor(C.char).text('Composite and PVC', L + cw2 + 30, y + 10); doc.font('B').fontSize(8.4).fillColor(C.ink).text((cp.upkeepNote || '') + ' Check railings, stairs and the frame every spring.', L + cw2 + 30, y + 25, { width: cw2 - 24, lineGap: 1 }); doc.y = y + 74 }
    // seasonal calendar visual: 12 months, season bands
    sec('Seasonal calendar', 'A year of deck care in Ottawa', undefined, 150)
    const sy = doc.y, mw = CW / 12, months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const seasonCol = { Winter: '#5B8DB8', Spring: C.green, Summer: '#E0A72E', Fall: '#C46A2F' }, span = { Spring: [3, 5], Summer: [5, 8], Fall: [8, 11], Winter: [11, 15] }
    months.forEach((m, i) => { doc.font('BS').fontSize(7).fillColor(C.muted).text(m.toUpperCase(), L + i * mw, sy, { width: mw, align: 'center', characterSpacing: 0.6, lineBreak: false }) })
    Object.entries(span).forEach(([s0, [a, b]]) => { for (let m = a; m < b; m++) { const mm = m % 12; doc.rect(L + mm * mw + 1, sy + 11, mw - 2, 8).fill(seasonCol[s0]) } })
    const cal = G.calendar || [], cw4 = (CW - 18) / 4; let calH = 0
    cal.forEach(([, d2]) => { doc.font('B').fontSize(7.8); calH = Math.max(calH, doc.heightOfString(d2, { width: cw4 - 20, lineGap: 0.8 })) })
    cal.forEach(([s0, d2], i) => { const x = L + i * (cw4 + 6), y = sy + 28; doc.roundedRect(x, y, cw4, calH + 30, 10).fill(C.ivory); doc.rect(x, y + 10, 3, 12).fill(seasonCol[s0] || C.green); doc.font('H7').fontSize(10).fillColor(C.char).text(s0, x + 10, y + 9); doc.font('B').fontSize(7.8).fillColor(C.ink).text(d2, x + 10, y + 24, { width: cw4 - 20, lineGap: 0.8 }) })
    doc.y = sy + 28 + calH + 42
    sec('Warning signs', 'Have these checked by a professional', undefined, 90)
    twoCol(G.warn || [], { dot: C.amber })

    // ---------- 4. costs: price, materials, lifespan chart, cost of ownership ----------
    pageTitle = 'Costs'
    sec('Pricing', 'What a new deck could cost today', 'Preliminary pricing for a typical Ottawa install, before tax. Final pricing depends on measurements, site conditions, structure, selections and scope.', 200)
    if (calc?.price) {
      const y = doc.y; doc.roundedRect(L, y, CW, 58, 14).fill(C.char); kick('Your preliminary price', L + 18, y + 13, C.greenL)
      doc.font('H').fontSize(21).fillColor('#fff').text(calc.price, L + 18, y + 25, { lineBreak: false })
      if (calc.selections) doc.font('B').fontSize(8.2).fillColor('#cfd3cf').text(calc.selections, L + 250, y + 22, { width: CW - 268, lineGap: 1, height: 30, ellipsis: true })
      doc.y = y + 68
    } else p('Use the deck cost calculator on the Property Insights page to add your preliminary price to this report.', { link: SITE + '/property-insights#pi-cost', underline: true, color: C.greenD, font: 'BS' })
    // materials table
    need(110); let ty = doc.y
    ;[['Material', 0], ['Installed price', 108], ['Lifespan', 214], ['Upkeep', 286]].forEach(([t, x]) => kick(t, L + x, ty, C.muted, 6.8))
    ty += 13
    ;(PRICING.materials || []).forEach((m, i) => { const o = { ...(OWN.materials || {})[m.id] }; doc.font('B').fontSize(8.2); const rh = Math.max(24, doc.heightOfString(o.upkeepNote || '', { width: CW - 296 }) + 12); if (i % 2 === 0) doc.rect(L, ty - 4, CW, rh).fill(C.ivory); doc.font('H7').fontSize(9.6).fillColor(C.char).text(m.label, L + 6, ty + 2, { width: 100 }); doc.font('BM').fontSize(9).fillColor(C.ink).text(`$${m.low} to $${m.high}${m.plus ? '+' : ''} / sq ft`, L + 108, ty + 2, { lineBreak: false }); doc.text(o.lifespan ? `${o.lifespan[0]} to ${o.lifespan[1]} yrs` : '', L + 214, ty + 2, { lineBreak: false }); doc.font('B').fontSize(8.2).fillColor(C.ink).text(o.upkeepNote || '', L + 286, ty + 2, { width: CW - 296, lineGap: 0.8 }); ty += rh })
    doc.y = ty + 10
    // lifespan comparison chart
    sec('Lifespan', 'Typical lifespan by material', 'Ranges for a maintained deck surface. Composite and PVC ranges reflect manufacturer warranties; a warranty is not a lifespan.', 140)
    const lcY = doc.y, lx0 = L + 108, lw = CW - 170, lmax = 50, lxv = (v) => lx0 + (lw * Math.min(v, lmax)) / lmax
    for (let v = 0; v <= lmax; v += 10) { doc.moveTo(lxv(v), lcY).lineTo(lxv(v), lcY + 4 * 22 + 2).lineWidth(0.5).dash(2, { space: 2 }).stroke('#d8d4ca').undash(); doc.font('B').fontSize(6.8).fillColor(C.muted).text(v + (v === lmax ? '+ yrs' : ''), lxv(v) - 10, lcY + 4 * 22 + 6, { width: 40, lineBreak: false }) }
    MAT.forEach((id, i) => { const o = (OWN.materials || {})[id] || {}, y = lcY + i * 22 + 3; doc.font('H7').fontSize(9).fillColor(C.char).text(MAT_LABEL[id], L, y + 2, { width: 100, lineBreak: false }); if (o.lifespan) { doc.roundedRect(lxv(o.lifespan[0]), y, Math.max(6, lxv(o.lifespan[1]) - lxv(o.lifespan[0])), 14, 7).fill(id === mat ? C.char : ['pt', 'cedar'].includes(id) ? C.amber : C.green); doc.font('BS').fontSize(7.4).fillColor(C.ink).text(`${o.lifespan[0]} to ${o.lifespan[1]}`, lxv(o.lifespan[1]) + 6, y + 3, { lineBreak: false }) } })
    if (hasDeck) { const x = lxv(dk.yearsSince); doc.moveTo(x, lcY - 6).lineTo(x, lcY + 4 * 22 + 2).lineWidth(1.4).stroke(C.red); doc.font('BS').fontSize(7.2).fillColor(C.red).text(`Your deck permit: ${yearsLabel(dk.yearsSince)}`, x + 4, lcY - 9, { lineBreak: false }) }
    doc.y = lcY + 4 * 22 + 22
    // cost of ownership chart (ranges)
    const knownArea = Number(area) > 0 ? Math.round(Number(area)) : null, useArea = knownArea || 300
    const rows = costRows(useArea, years, withReplace, assume)
    sec('Cost of ownership', `${years}-year cost of ownership`, `Illustrative ranges. ${knownArea ? `${useArea} sq ft deck (the size you entered).` : 'Example 300 sq ft deck; enter your size on the page for your own numbers.'} Boards and frame, today's prices before tax.`, 220)
    const cY = doc.y + 2, bx = L + 108, bwid = CW - 108 - 128, cmax = Math.max(...rows.map((r) => r.total[1]))
    rows.forEach((r, i) => {
      const y = cY + i * 27; doc.font('H7').fontSize(9.4).fillColor(C.char).text(MAT_LABEL[r.id], L, y + 5, { width: 104, lineBreak: false })
      doc.roundedRect(bx, y, bwid, 19, 4).fill('#F2F0EA'); let x = bx
      ;[[r.build[0], C.char], [r.stain[0], C.amber], [r.upkeep[0], C.greenL], [r.repl[0], '#C4472F']].forEach(([v, col]) => { if (v > 0) { const w = (bwid * v) / cmax; doc.rect(x, y, w, 19).fill(col); x += w } })
      const ext = (bwid * (r.total[1] - r.total[0])) / cmax; if (ext > 0.5) { doc.save(); doc.rect(x, y, ext, 19).clip(); doc.rect(x, y, ext, 19).fill('#e4e1d9'); for (let k = -19; k < ext; k += 5) doc.moveTo(x + k, y + 19).lineTo(x + k + 19, y).lineWidth(1.2).stroke('#c9c5ba'); doc.restore() }
      doc.font('H7').fontSize(9.2).fillColor(C.char).text(range(r.total), bx + bwid + 8, y + 5, { width: 120, align: 'right', lineBreak: false })
    })
    let gx = bx, gyy = cY + 4 * 27 + 2
    ;[['Build', C.char], ['Staining and prep', C.amber], ['Repairs', C.greenL], ['Re-deck', '#C4472F'], ['Up to high estimate', '#d6d2c8']].forEach(([t, col]) => { doc.rect(gx, gyy + 2, 8, 8).fill(col); doc.font('B').fontSize(7.4).fillColor(C.muted).text(t, gx + 11, gyy + 1, { lineBreak: false }); gx += doc.widthOfString(t) + 24 })
    doc.y = gyy + 18
    const wd = rows[0]
    p(`How we calculate: build uses our calculator range per sq ft. Wood is restained every ${(wd.a.stainEveryYears || [])[0]} to ${(wd.a.stainEveryYears || [])[1]} years at $${(wd.a.stainPerSqFt || [])[0]} to $${(wd.a.stainPerSqFt || [])[1]} per sq ft depending on stain tone, plus $${wd.a.prepPerSqFt} per sq ft prep (washing and sanding) each time: ${wd.restains[0]} to ${wd.restains[1]} restains over ${years} years. Composite and PVC need no staining (a light wash, minimal cost). Repairs allowance per year: ${MAT.map((id) => `${MAT_LABEL[id].toLowerCase()} ${rows.find((r) => r.id === id).a.repairsPctYear}%`).join(', ')} of build cost. ${withReplace ? 'A re-deck is added once when the period is longer than the low end of the lifespan range.' : 'No re-deck included.'} No inflation.`, { size: 7.6, color: C.muted, after: 4 })

    // ---------- 5. sun (only from the homeowner's own answer), checklist, sources ----------
    let sun = null
    if (facing && DIRS[facing] != null) sun = solar(DIRS[facing])
    pageTitle = 'Next steps'
    if (sun) {
      sec('Sun and your backyard', `Your backyard faces ${DIR_NAME[facing]}`, 'Calculated sun positions for Ottawa on clear days. Geometry only: trees, buildings, fences and rooflines are not included.', 150)
      const sy2 = doc.y, tw = CW - 176
      ;[['', 0], ['Sunrise', 86], ['Sunset', 180], ['Daylight', 290]].forEach(([t, x]) => kick(t, L + x, sy2, C.muted, 6.8))
      sun.forEach((s, i) => { const y = sy2 + 13 + i * 19; if (i % 2 === 0) doc.rect(L, y - 3, tw, 19).fill(C.ivory); doc.font('BS').fontSize(8.4).fillColor(C.char).text(s.label, L + 4, y + 1, { lineBreak: false }); doc.font('B').fontSize(8.4).fillColor(C.ink).text(`${tfmt(s.rise.t)} ${compass8(s.rise.az)}`, L + 86, y + 1, { lineBreak: false }).text(`${tfmt(s.set.t)} ${compass8(s.set.az)}`, L + 180, y + 1, { lineBreak: false }).text(s.daylight.toFixed(1) + ' h', L + 290, y + 1, { lineBreak: false }) })
      const bx2 = L + tw + 16, bw2 = 160, mxh = Math.max(...sun.map((s) => s.daylight))
      kick('Hours of sun on the yard side', bx2, sy2, C.muted, 6.8)
      sun.forEach((s, i) => { const y = sy2 + 13 + i * 19, w = ((bw2 - 50) * s.yard) / mxh; doc.roundedRect(bx2, y, bw2 - 50, 12, 6).fill(C.ivory); doc.roundedRect(bx2, y, Math.max(4, w), 12, 6).fill('#E0A72E'); doc.font('BS').fontSize(7.6).fillColor(C.ink).text(s.yard.toFixed(1) + ' h', bx2 + bw2 - 44, y + 2, { lineBreak: false }) })
      doc.y = sy2 + 13 + 4 * 19 + 12
    }
    sec('Plan', 'Your project checklist', undefined, 150)
    const cl = G.checklist || [], ccw = (CW - 18) / 2, half = Math.ceil(cl.length / 2)
    const cardH = (d2) => { doc.font('B').fontSize(8); return doc.heightOfString(d2, { width: ccw - 36, lineGap: 0.6 }) + 34 }
    for (let i = 0; i < half; i++) {
      const pair = [cl[i], cl[i + half]].filter(Boolean), hh = Math.max(...pair.map((c) => cardH(c[2]) + (c[3] ? 11 : 0))); need(hh + 6); const y = doc.y
      pair.forEach(([id, t, d2, url, label], j) => { const x = L + j * (ccw + 18), n = j ? i + half + 1 : i + 1; const done = (id === 'assess' && assessment) || (id === 'budget' && calc?.price); doc.roundedRect(x, y, ccw, hh, 10).fill(C.ivory); doc.roundedRect(x + 10, y + 10, 13, 13, 3).lineWidth(1.2).stroke(C.green); if (done) { doc.roundedRect(x + 10, y + 10, 13, 13, 3).fill(C.green); doc.moveTo(x + 13, y + 16.5).lineTo(x + 15.8, y + 19.5).lineTo(x + 20.5, y + 13.5).lineWidth(1.6).stroke('#fff') } doc.font('H7').fontSize(9.4).fillColor(C.char).text(`${n}. ${t}`, x + 30, y + 10, { width: ccw - 40 }); doc.font('B').fontSize(8).fillColor(C.ink).text(d2, x + 30, doc.y + 2, { width: ccw - 36, lineGap: 0.6 }); if (url) doc.font('BS').fontSize(7.8).fillColor(C.greenD).text(label + ' ↗', x + 30, doc.y + 2, { width: ccw - 40, link: url, underline: true }) })
      doc.y = y + hh + 6
    }
    doc.y += 4
    // fill a short last page with a ruled notes box (useful when printed), never with invented content
    if (BOTTOM - doc.y >= 120) {
      const ny0 = doc.y + 6, nh = BOTTOM - ny0 - 4
      doc.roundedRect(L, ny0, CW, nh, 14).lineWidth(0.8).stroke(C.line)
      kick('Your notes', L + 16, ny0 + 14); doc.font('B').fontSize(7.6).fillColor(C.muted).text('Measurements, ideas and questions for your estimate visit.', L + 90, ny0 + 13.5, { lineBreak: false })
      for (let y = ny0 + 44; y < ny0 + nh - 10; y += 22) doc.moveTo(L + 16, y).lineTo(L + CW - 16, y).lineWidth(0.5).stroke('#dcd8ce')
      doc.y = BOTTOM
    }

    // ---------- 6. final page: from Ottawa Deck Pro (ideas, photos, about, estimate) ----------
    newPage('From Ottawa Deck Pro')
    sec('Ideas for your backyard', result ? 'Recommended from your report' : 'Popular ideas for Ottawa backyards', result ? 'Ranked from your permit history and your answers. Photos are Ottawa Deck Pro projects.' : 'Photos are Ottawa Deck Pro projects.', 60)
    const list = recs(result, assessment, sun).slice(0, 6), gw3 = (CW - 20) / 3, gy0 = doc.y
    list.forEach((k, i) => {
      const r = (G.recs || {})[k]; if (!r) return
      const x = L + (i % 3) * (gw3 + 10), y = gy0 + Math.floor(i / 3) * 166
      doc.save(); doc.roundedRect(x, y, gw3, 98, 10).clip(); if (img(k)) doc.image(img(k), x, y, { width: gw3, height: 98, cover: [gw3, 98], align: 'center', valign: 'center' }); doc.restore()
      doc.font('H7').fontSize(9.6).fillColor(C.char).text(r[0], x, y + 104, { width: gw3, height: 13, link: SITE + r[2], underline: false, ellipsis: true })
      doc.font('B').fontSize(7.8).fillColor(C.ink).text(r[1], x, y + 118, { width: gw3, lineGap: 0.6, height: 44, ellipsis: true })
    })
    const ny = gy0 + 2 * 166 + 4
    doc.roundedRect(L, ny, CW, 150, 18).fill(C.char)
    kick('Your complimentary estimate', L + 24, ny + 20, C.greenL)
    doc.font('H').fontSize(21).fillColor('#fff').text('Book your free estimate', L + 24, ny + 35)
    doc.font('B').fontSize(9.4).fillColor('#d6d9d6').text((book?.url ? 'Scan the code or tap the button: your name, email and address are already filled in, just add your phone number. ' : 'Scan the code or tap the button to book. ') + 'Measurements, a detailed estimate, a 2D layout and 3D renderings, all complimentary.', L + 24, ny + 62, { width: CW - 190, lineGap: 1.5 })
    doc.roundedRect(L + 24, ny + 108, 176, 28, 14).fill(C.green); doc.font('H').fontSize(10.5).fillColor(C.char).text('Book my free estimate', L + 24, ny + 116.5, { width: 176, align: 'center', link: bookUrl, underline: false })
    doc.font('BS').fontSize(8.6).fillColor('#cfd3cf').text('Or call or text 613-639-1744', L + 212, ny + 117, { width: 160, link: 'tel:6136391744' })
    doc.roundedRect(L + CW - 140, ny + 21, 112, 112, 12).fill('#fff'); doc.image(book?.qr || ASSET('qr.png'), L + CW - 134, ny + 27, { width: 100, height: 100 })
    const ay2 = ny + 166
    doc.image(logo, L, ay2, { width: 40, height: 40 })
    doc.font('H7').fontSize(10.5).fillColor(C.char).text('Ottawa Deck Pro', L + 52, ay2 + 2)
    doc.font('B').fontSize(8.8).fillColor(C.ink).text('Family-owned in Stittsville, with more than 1,500 decks built, a mix of wood and Trex. 6930 Fallowfield Road, Ottawa, ON · 613-639-1744 · hello@ottawadeckpro.ca · ottawadeckpro.ca', L + 52, ay2 + 17, { width: CW - 52, lineGap: 1.2 })
    // fine print, last page only: permit disclaimer, report limits, required licence attribution (with the licence link)
    doc.page.margins.bottom = 0 // fine print sits inside the bottom margin; never start a new page
    doc.font('B').fontSize(6.6).fillColor(C.muted).text('A permit is not proof the work was built. Not an official City of Ottawa document. This report is not a property inspection, a structural assessment, a certification or a title search. Condition results come from your own answers; pricing and cost comparisons are preliminary and illustrative, not a quote.' + (map?.tiles?.length ? ' Cover image: ' + map.attribution : ''), L, H - 78, { width: CW, lineGap: 0.8 })
    doc.text('Contains information licensed under the Open Government Licence – City of Ottawa.', L, doc.y + 2, { width: CW, link: 'https://www.ottawa.ca/opendata', underline: false })

    // ---------- footers ----------
    const rng = doc.bufferedPageRange()
    for (let i = 1; i < rng.count; i++) {
      doc.switchToPage(i); doc.page.margins.bottom = 0
      doc.moveTo(L, H - 40).lineTo(L + CW, H - 40).lineWidth(0.6).stroke(C.line)
      doc.font('B').fontSize(7.6).fillColor(C.muted).text('Ottawa Deck Pro · 613-639-1744 · ottawadeckpro.ca', L, H - 31, { width: CW / 2, lineBreak: false, link: SITE })
      doc.text(`Page ${i + 1} of ${rng.count}`, L + CW / 2, H - 31, { width: CW / 2, align: 'right', lineBreak: false })
      doc.rect(0, H - 6, W, 6).fill(C.green)
    }
    doc.end()
  })
}
