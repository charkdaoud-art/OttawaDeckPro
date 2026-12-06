// Property Insights PDF report: a real, server-generated, one-click download (pdfkit, no browser printing).
// Brand: transparent ODP logo on light backgrounds only, Manrope + Inter, site colours, real ODP project photos.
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

function costRows(area, years, withRe, assume) {
  const prices = Object.fromEntries((PRICING.materials || []).map((m) => [m.id, m]))
  return MAT.map((id) => {
    const m = prices[id] || { low: 0, high: 0 }, a = { ...(OWN.materials || {})[id], ...(assume?.[id] || {}) }
    const initial = area * (m.low + m.high) / 2, seals = a.sealEveryYears > 0 ? Math.floor(years / a.sealEveryYears) : 0
    const seal = seals * area * (a.sealPerSqFt || 0), clean = years * area * (a.cleanPerSqFtYear || 0), repairs = years * initial * (a.repairsPctYear || 0) / 100
    const repl = withRe && a.lifespan && a.lifespan[0] < years ? initial : 0
    return { id, initial, seal, upkeep: clean + repairs, repl, total: initial + seal + clean + repairs + repl, life: a.lifespan }
  })
}

/** Builds the PDF and resolves with a Buffer. `result` is the server's own public result (or null for the planning guide). */
export function buildReportPdf({ result = null, first = '', assessment = null, calc = null, facing = null, area = null, assume = null, years = 20, withReplace = true, now = new Date() }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'LETTER', margins: { top: 64, bottom: 64, left: 54, right: 54 }, bufferPages: true, autoFirstPage: false, info: { Title: 'Ottawa Deck Pro: Personalized Property & Outdoor Living Report', Author: 'Ottawa Deck Pro', Subject: 'Property Insights report', Keywords: 'Ottawa deck, property report, deck age' } })
    const chunks = []; doc.on('data', (c) => chunks.push(c)); doc.on('end', () => resolve(Buffer.concat(chunks))); doc.on('error', reject)
    doc.registerFont('H', FONT('manrope-latin-800-normal.woff')); doc.registerFont('H7', FONT('manrope-latin-700-normal.woff'))
    doc.registerFont('B', FONT('Inter-Regular.otf')); doc.registerFont('BM', FONT('Inter-Medium.otf')); doc.registerFont('BS', FONT('Inter-SemiBold.otf'))
    const W = 612, H = 792, L = 54, CW = W - 108, BOTTOM = H - 74
    const logo = ASSET('logo.png'), img = (k) => ASSET(k + '.jpg')
    const dk = result?.deck, events = result?.events || []
    const dateStr = now.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Toronto' })
    let pageTitle = ''
    const header = () => {
      doc.rect(0, 0, W, 44).fill(C.ivory)
      doc.image(logo, L, 8, { width: 28, height: 28 })
      doc.font('H').fontSize(9.5).fillColor(C.char).text('OTTAWA DECK PRO', L + 36, 14, { characterSpacing: 1.4, lineBreak: false })
      doc.font('BM').fontSize(8).fillColor(C.muted).text('PERSONALIZED PROPERTY & OUTDOOR LIVING REPORT', L + 36, 26, { characterSpacing: 0.8, lineBreak: false })
      doc.font('BS').fontSize(8.5).fillColor(C.greenD).text(pageTitle.toUpperCase(), L, 18, { width: CW, align: 'right', characterSpacing: 1, lineBreak: false })
      doc.y = 70; doc.x = L
    }
    const newPage = (title) => { pageTitle = title; doc.addPage(); header() }
    const need = (h) => { if (doc.y + h > BOTTOM) { doc.addPage(); header() } }
    const h2 = (t, sub) => { need(60); doc.font('H').fontSize(19).fillColor(C.char).text(t, L, doc.y, { width: CW }); if (sub) doc.font('B').fontSize(9.5).fillColor(C.muted).text(sub, { width: CW }); doc.moveDown(0.6) }
    const h3 = (t) => { need(40); doc.font('H7').fontSize(12.5).fillColor(C.char).text(t, L, doc.y, { width: CW }); doc.moveDown(0.25) }
    const p = (t, o = {}) => { doc.font(o.font || 'B').fontSize(o.size || 10.5).fillColor(o.color || C.ink); need(doc.heightOfString(t, { width: o.width || CW }) + 4); doc.text(t, o.x || L, doc.y, { width: o.width || CW, lineGap: 2.2, ...(o.link ? { link: o.link, underline: true } : {}) }); doc.moveDown(o.after ?? 0.45) }
    const bullets = (list, o = {}) => list.forEach((t) => { doc.font('B').fontSize(10.2); need(doc.heightOfString(t, { width: CW - 16 }) + 4); doc.circle(L + 4, doc.y + 6, 2.4).fill(o.dot || C.green); doc.fillColor(C.ink).text(t, L + 14, doc.y, { width: CW - 14, lineGap: 2 }); doc.moveDown(0.25) })
    const box = (h, fill = C.ivory, r = 12) => { need(h + 6); const y = doc.y; doc.roundedRect(L, y, CW, h, r).fill(fill); return y }
    const pill = (t, x, y, fill, color) => { doc.font('BS').fontSize(8); const w = doc.widthOfString(t) + 14; doc.roundedRect(x, y, w, 15, 7.5).fill(fill); doc.fillColor(color).text(t, x + 7, y + 3.6, { lineBreak: false }); return w }

    // ---------- 1. cover (light, so the logo stays on a transparent background) ----------
    doc.addPage()
    doc.page.margins.bottom = 0 // the cover is laid out by hand
    doc.rect(0, 0, W, H).fill(C.ivory)
    doc.image(logo, L, 50, { width: 64, height: 64 })
    doc.font('H').fontSize(12).fillColor(C.char).text('OTTAWA DECK PRO', L + 76, 70, { characterSpacing: 2, lineBreak: false })
    doc.font('BM').fontSize(8.5).fillColor(C.muted).text('OUTDOOR LIVING. ELEVATED.', L + 76, 88, { characterSpacing: 2.4, lineBreak: false })
    doc.font('BS').fontSize(10).fillColor(C.greenD).text('PERSONALIZED PROPERTY & OUTDOOR LIVING REPORT', L, 168, { characterSpacing: 1.6 })
    doc.font('H').fontSize(result ? 34 : 30).fillColor(C.char).text(result ? titleCase(result.address) : 'Your deck planning guide', L, 190, { width: CW, lineGap: -2 })
    doc.font('B').fontSize(12).fillColor(C.muted).text([result?.buildingType, result?.municipality, result ? 'Ottawa, Ontario' : ''].filter(Boolean).join(' · ') || 'Ottawa, Ontario', L, doc.y + 8, { width: CW })
    doc.font('BM').fontSize(11).fillColor(C.ink).text(`Prepared ${dateStr}${first ? ' for ' + first : ''}`, L, doc.y + 6)
    const cy = 360
    doc.save(); doc.roundedRect(L, cy, CW, 300, 18).clip(); doc.image(img('cover'), L, cy - 40, { width: CW }); doc.restore()
    doc.font('B').fontSize(8).fillColor(C.muted).text('An Ottawa Deck Pro project: composite deck with picture-frame border and lit stairs under a covered balcony.', L, cy + 306, { width: CW })
    doc.font('B').fontSize(8.5).fillColor(C.muted).text('Permit coverage: City of Ottawa building permits issued July 2011 to October 2026 (January to June 2011 is not published by the City). Ottawa only for now.', L, 708, { width: CW })
    doc.text('Contains information licensed under the Open Government Licence – City of Ottawa.', L, doc.y + 2, { width: CW, link: 'https://www.ottawa.ca/opendata', underline: false })

    // ---------- 2. property and deck history ----------
    if (result) {
      newPage('Property history')
      h2('Your property at a glance', `${events.length} recorded permit${events.length === 1 ? '' : 's'} · ${result.municipality || 'Ottawa'}`)
      // deck intelligence card
      const deckTxt = dk?.found && !dk.removed ? `Your deck permit was issued approximately ${dk.yearsSince} year${dk.yearsSince === 1 ? '' : 's'} ago (${dk.latestYear}).` : dk?.found ? `The most recent deck record here is a ${dk.latestActionLabel.toLowerCase()} permit from ${dk.latestYear}.` : 'No deck permit was found for this address.'
      const sub = dk?.found && !dk.removed ? 'The actual age of your deck depends on when construction was completed and whether the original deck is still there.' : 'That does not mean there is no deck: many low ground-level decks in Ottawa do not need a permit, and older decks may predate our records.'
      const y = box(dk?.found && !dk.removed ? 150 : 96, C.char, 16)
      if (dk?.found && !dk.removed) { doc.font('H').fontSize(54).fillColor(C.greenL).text(String(dk.yearsSince), L + 22, y + 26, { width: 110, lineBreak: false }); doc.font('BS').fontSize(8.5).fillColor('#bfc3bf').text('YEARS SINCE YOUR\nDECK PERMIT', L + 22, y + 92, { width: 110, characterSpacing: 1 }) }
      const tx = dk?.found && !dk.removed ? L + 140 : L + 22, tw = CW - (tx - L) - 22
      doc.font('BS').fontSize(8).fillColor(C.greenL).text('DECK INTELLIGENCE', tx, y + 20, { characterSpacing: 1.4 })
      doc.font('H7').fontSize(14).fillColor('#ffffff').text(deckTxt, tx, y + 36, { width: tw, lineGap: 1 })
      doc.font('B').fontSize(9.5).fillColor('#cfd2cf').text(sub, tx, doc.y + 4, { width: tw, lineGap: 1.5 })
      if (dk?.found && !dk.removed) {
        const facts = [['Permit year', String(dk.latestYear)], ['Permit type', dk.latestActionLabel]]
        if (dk.details?.areaSqFt) facts.push(['Recorded area', `about ${dk.details.areaSqFt} sq ft`])
        if (dk.details?.level) facts.push(['Level', { ground: 'Ground level', upper: 'Upper level', multi: 'Multi-level', roof: 'Rooftop' }[dk.details.level]])
        let fx = tx; const fy = doc.y + 8
        facts.slice(0, 4).forEach(([k, v]) => { doc.font('BS').fontSize(7).fillColor('#9fa39f').text(k.toUpperCase(), fx, fy, { characterSpacing: 0.8, lineBreak: false }); doc.font('H7').fontSize(11).fillColor('#fff').text(v, fx, fy + 10, { lineBreak: false }); fx += Math.max(84, doc.widthOfString(v) + 22) })
      }
      doc.y = y + (dk?.found && !dk.removed ? 150 : 96) + 14
      if (dk?.details?.areaSqFt) p('Recorded area is the square footage on a deck-only permit. It may not match what was built.', { size: 8.5, color: C.muted })
      if (dk?.found && !dk.removed) { p('What to consider: ' + BAND[dk.band], { size: 10 }); if (dk.multiple) p(`${dk.count} deck-related permits are on record. Each is listed below; we do not assume which one describes the deck you have today.`, { size: 10 }) }
      // timeline
      h3('Recorded improvement timeline')
      p('Recorded permit events, not verified completed construction. A permit is not proof the work was built.', { size: 9, color: C.muted, after: 0.6 })
      const tlx = L + 54
      events.slice().reverse().forEach((e, i, arr) => {
        doc.font('BS').fontSize(10.5); const txt = e.summary + (e.superseded ? ' (later replaced or demolished)' : ''); const hh = Math.max(32, doc.heightOfString(txt, { width: CW - 80 }) + 20)
        need(hh + 4)
        const y0 = doc.y
        if (i < arr.length - 1) doc.moveTo(tlx + 6, y0 + 14).lineTo(tlx + 6, y0 + hh + 4).lineWidth(1.5).stroke('#cfe4b8')
        doc.circle(tlx + 6, y0 + 9, 6).fill(e.category === 'deck' ? C.green : e.group === 'pool' ? '#5B8DB8' : '#9aa1a8')
        doc.font('H').fontSize(13).fillColor(C.greenD).text(String(e.year || 'n/a'), L, y0 + 2, { width: 46, align: 'right', lineBreak: false })
        doc.font('BS').fontSize(10.5).fillColor(e.superseded ? C.muted : C.ink).text(txt, tlx + 20, y0 + 1, { width: CW - 80 })
        doc.font('B').fontSize(8.5).fillColor(C.muted).text([e.label, e.actionLabel, e.confidence === 'medium' ? 'description may be ambiguous' : ''].filter(Boolean).join(' · '), tlx + 20, doc.y + 1, { width: CW - 80 })
        doc.y = y0 + hh
      })
      if (result.area) {
        h3(`Outdoor living in ${result.area.name}`)
        p(`${result.area.properties.toLocaleString('en-CA')} homes with recorded permits · ${result.area.deckPermits.toLocaleString('en-CA')} deck permits · ${result.area.poolPermits.toLocaleString('en-CA')} pool and hot tub permits · ${result.area.additionPermits.toLocaleString('en-CA')} addition permits. Area totals only; no individual properties.`, { size: 10 })
        const yrs = Object.keys(result.area.deckByYear || {}); if (yrs.length) {
          need(110); const by = doc.y + 6, bh = 70, bw = Math.min(26, (CW - 10) / yrs.length - 4), max = Math.max(...yrs.map((y) => result.area.deckByYear[y]))
          yrs.forEach((y, i) => { const v = result.area.deckByYear[y], h = (bh * v) / max, x = L + i * (bw + 4); doc.roundedRect(x, by + bh - h, bw, h, 3).fill(C.green); doc.font('B').fontSize(6.5).fillColor(C.muted).text("'" + y.slice(2), x, by + bh + 3, { width: bw, align: 'center' }) })
          doc.y = by + bh + 16; p('Deck permits by year in this area.', { size: 8.5, color: C.muted })
        }
      }
    }

    // ---------- 3. condition and upkeep ----------
    newPage('Condition and upkeep')
    h2('Your condition check', assessment ? 'Based on the answers you gave on the Property Insights page.' : undefined)
    if (assessment?.result && REC_TITLE[assessment.result]) {
      const y = box(64, C.paleG)
      doc.font('BS').fontSize(8).fillColor(C.greenD).text('PRELIMINARY RECOMMENDATION', L + 18, y + 14, { characterSpacing: 1.2 })
      doc.font('H').fontSize(20).fillColor(C.char).text(REC_TITLE[assessment.result], L + 18, y + 28)
      doc.y = y + 76
      p(REC_TEXT[assessment.result])
      if (assessment.reasons?.length) bullets(assessment.reasons.slice(0, 7))
      if (assessment.hazard) { const hy = box(46, C.warnBg); doc.font('BS').fontSize(10).fillColor('#7a4100').text('Safety note: based on what you reported, avoid using the affected part of the deck until it has been professionally assessed.', L + 16, hy + 10, { width: CW - 32 }); doc.y = hy + 56 }
    } else p('You have not completed the condition check yet. It takes about a minute on the Property Insights page, and it works with or without a permit record.', { link: SITE + '/property-insights#assess' })
    p('This is a preliminary recommendation based on your answers. It is not a structural inspection and it never confirms that a deck is safe.', { size: 8.5, color: C.muted, after: 0.8 })
    const grid = [['Maintain', 'Cosmetic wear only: clean, refinish wood on schedule, check railings, stairs and connections every year.'], ['Repair', 'Damage in specific spots on a sound frame: a professional assessment tells you whether targeted repairs will do.'], ['Resurface', 'New boards and railings on a sound frame. The structure must be professionally assessed first.'], ['Replace', 'Structural concerns, widespread rot, or a new size and layout. Start with an on-site assessment.']]
    need(150); const gy = doc.y, gw = (CW - 12) / 2
    grid.forEach(([t, d], i) => { const x = L + (i % 2) * (gw + 12), y = gy + Math.floor(i / 2) * 72; doc.roundedRect(x, y, gw, 64, 10).fill(C.ivory); doc.font('H7').fontSize(11.5).fillColor(C.char).text(t, x + 12, y + 10); doc.font('B').fontSize(8.8).fillColor(C.ink).text(d, x + 12, y + 26, { width: gw - 24, lineGap: 1 }) })
    doc.y = gy + 152
    const mat = assessment?.material && MAT.includes(assessment.material) ? assessment.material : null
    h2('Maintenance' + (mat ? ': ' + MAT_LABEL[mat] : ''), mat ? 'For the decking material you told us about.' : 'Pick your material on the page for material-specific care. General guidance below.')
    bullets((G.care || {})[mat || 'pt'] && mat ? G.care[mat] : ['Clean the surface at least once a year and keep gaps clear so water drains.', 'Wood decks need regular staining or sealing; composite and PVC do not.', 'Inspect posts, joists, connections, railings and stairs every spring.'])
    h3('Seasonal calendar')
    need(96); const cy2 = doc.y, cw4 = (CW - 18) / 4
    ;(G.calendar || []).forEach(([s, d], i) => { const x = L + i * (cw4 + 6); doc.roundedRect(x, cy2, cw4, 90, 10).fill(C.ivory); doc.font('H7').fontSize(10.5).fillColor(C.greenD).text(s, x + 10, cy2 + 9); doc.font('B').fontSize(7.8).fillColor(C.ink).text(d, x + 10, cy2 + 24, { width: cw4 - 20, lineGap: 0.8 }) })
    doc.y = cy2 + 100
    h3('Warning signs to have checked')
    bullets(G.warn || [], { dot: C.amber })
    if (mat && OWN.materials?.[mat]?.lifespan) p(`Typical lifespan range for ${MAT_LABEL[mat].toLowerCase()}: ${OWN.materials[mat].lifespan[0]} to ${OWN.materials[mat].lifespan[1]} years${OWN.confirmed ? '' : ' (draft range)'}. Age alone does not tell you how much life is left; the frame, footings and upkeep matter more.`, { size: 9.5, color: C.muted })

    // ---------- 4. pricing and cost of ownership ----------
    newPage('Pricing')
    h2('What a new deck could cost today')
    if (calc?.price) {
      const y = box(70, C.char, 14)
      doc.font('BS').fontSize(8).fillColor(C.greenL).text('YOUR PRELIMINARY PRICE', L + 18, y + 14, { characterSpacing: 1.2 })
      doc.font('H').fontSize(24).fillColor('#fff').text(calc.price, L + 18, y + 28, { lineBreak: false })
      doc.y = y + 80; if (calc.selections) p('From the deck cost calculator: ' + calc.selections, { size: 9.5, color: C.muted })
    } else p('Use the deck cost calculator on the Property Insights page to add your preliminary price to this report.', { link: SITE + '/property-insights#pi-cost' })
    p('Preliminary pricing for a typical Ottawa install, before tax. Final pricing depends on professional measurements, site conditions, structural requirements, material selections and the final scope.', { size: 8.5, color: C.muted, after: 0.7 })
    h3('Decking materials compared')
    need(120); let ty = doc.y
    ;[['Material', 0], ['Installed price', 140], ['Upkeep', 270]].forEach(([t, x]) => doc.font('BS').fontSize(8).fillColor(C.muted).text(t.toUpperCase(), L + x, ty, { characterSpacing: 0.8 }))
    ty += 16
    ;(PRICING.materials || []).forEach((m) => { doc.moveTo(L, ty - 4).lineTo(L + CW, ty - 4).lineWidth(0.6).stroke(C.line); doc.font('H7').fontSize(10.5).fillColor(C.char).text(m.label, L, ty); doc.font('B').fontSize(10).fillColor(C.ink).text(`$${m.low} to $${m.high}${m.plus ? '+' : ''} per sq ft`, L + 140, ty); doc.font('B').fontSize(9).fillColor(C.ink).text(MAT_NOTE[m.id] || '', L + 270, ty, { width: CW - 270 }); ty = Math.max(doc.y, ty + 14) + 8 })
    doc.y = ty + 8
    // ownership chart
    const knownArea = Number(area) > 0 ? Math.round(Number(area)) : null
    const useArea = knownArea || 300
    const rows = costRows(useArea, years, withReplace, assume)
    h2(`${years}-year cost of ownership`, `Illustrative only. ${knownArea ? `${useArea} sq ft deck (the size you entered).` : 'Example 300 sq ft deck: enter your size on the page for your own numbers.'} Boards and frame, today's prices before tax.${OWN.confirmed ? '' : ' Assumptions are drafts awaiting owner approval.'}`)
    need(150); const by0 = doc.y + 4, max = Math.max(...rows.map((r) => r.total)), bx = L + 104, bwid = CW - 104 - 70
    rows.forEach((r, i) => {
      const y = by0 + i * 30; doc.font('H7').fontSize(10).fillColor(C.char).text(MAT_LABEL[r.id], L, y + 5, { width: 100 })
      let x = bx; doc.roundedRect(bx, y, bwid, 20, 4).fill('#F2F0EA')
      ;[[r.initial, C.char], [r.seal, C.amber], [r.upkeep, C.greenL], [r.repl, C.red]].forEach(([v, col]) => { if (v > 0) { const w = (bwid * v) / max; doc.rect(x, y, w, 20).fill(col); x += w } })
      doc.font('H7').fontSize(10.5).fillColor(C.char).text(money(r.total), bx + bwid + 8, y + 5, { width: 62, align: 'right' })
    })
    let ly = by0 + 4 * 30 + 4, lx = L + 104
    ;[['Build', C.char], ['Staining and sealing', C.amber], ['Cleaning and repairs', C.greenL], ['Re-deck', C.red]].forEach(([t, col]) => { doc.rect(lx, ly + 2, 8, 8).fill(col); doc.font('B').fontSize(8).fillColor(C.muted).text(t, lx + 12, ly + 1, { lineBreak: false }); lx += doc.widthOfString(t) + 30 })
    doc.y = ly + 20
    p(`Build uses the middle of our calculator range. Re-deck is added once when the period is longer than the low end of the material's lifespan range. Assumptions per material (seal interval and cost, cleaning, repair allowance, lifespan) are editable on the page and listed in the appendix.`, { size: 8.5, color: C.muted })

    // ---------- 5. ideas ----------
    newPage('Ideas')
    let sun = null
    if (facing && DIRS[facing] != null) sun = solar(DIRS[facing])
    h2('Recommended for your backyard', 'Ranked from your report and your answers. Photos are Ottawa Deck Pro projects.')
    const list = recs(result, assessment, sun), pw = (CW - 14) / 2
    list.forEach((k, i) => {
      const r = (G.recs || {})[k]; if (!r) return
      if (i % 2 === 0) need(196)
      const col = i % 2, x = L + col * (pw + 14), y = col === 0 ? doc.y : doc.y - 186
      doc.save(); doc.roundedRect(x, y, pw, 110, 10).clip(); if (img(k)) doc.image(img(k), x, y, { width: pw, height: 110, cover: [pw, 110], align: 'center', valign: 'center' }); doc.restore()
      doc.font('H7').fontSize(11).fillColor(C.char).text(r[0], x, y + 118, { width: pw, link: SITE + r[2], underline: false })
      doc.font('B').fontSize(8.8).fillColor(C.ink).text(r[1], x, y + 134, { width: pw, lineGap: 1 })
      doc.y = y + 186
    })
    if (sun) {
      h2('Sun and your backyard', `You told us your backyard faces ${DIR_NAME[facing]}. Calculated for Ottawa on clear days.`)
      need(110); let sy = doc.y
      ;[['', 0], ['Sunrise', 120], ['Sunset', 220], ['Daylight', 320], ['Sun on yard side', 400]].forEach(([t, x]) => doc.font('BS').fontSize(7.5).fillColor(C.muted).text(t.toUpperCase(), L + x, sy, { characterSpacing: 0.6 }))
      sy += 14
      sun.forEach((s) => { doc.moveTo(L, sy - 3).lineTo(L + CW, sy - 3).lineWidth(0.5).stroke(C.line); doc.font('BS').fontSize(9.5).fillColor(C.char).text(s.label, L, sy); doc.font('B').fontSize(9.5).fillColor(C.ink).text(`${tfmt(s.rise.t)} ${compass8(s.rise.az)}`, L + 120, sy).text(`${tfmt(s.set.t)} ${compass8(s.set.az)}`, L + 220, sy).text(s.daylight.toFixed(1) + ' h', L + 320, sy).text('about ' + s.yard.toFixed(1) + ' h', L + 400, sy); sy += 18 })
      doc.y = sy + 6
      p('"Sun on yard side" is geometry only: it does not include trees, neighbouring buildings, fences or your roofline, which can shade your yard.', { size: 8.5, color: C.muted })
    } else p('Want sun and shade advice? Choose which way your backyard faces in the "Sun and orientation" section on the page and download the report again.', { size: 9.5, color: C.muted, link: SITE + '/property-insights#pi-plan' })

    // ---------- 6. checklist, next steps, about, legal ----------
    newPage('Next steps')
    h2('Your project checklist')
    ;(G.checklist || []).forEach(([id, t, d, url, label], i) => {
      doc.font('B').fontSize(9.2); const hgt = doc.heightOfString(d, { width: CW - 40 }) + 22; need(hgt + 4)
      const y = doc.y; doc.roundedRect(L, y + 1, 12, 12, 3).lineWidth(1.2).stroke(C.green)
      const done = (id === 'assess' && assessment) || (id === 'budget' && calc?.price)
      if (done) doc.moveTo(L + 3, y + 7).lineTo(L + 5.5, y + 10).lineTo(L + 10, y + 4).lineWidth(1.6).stroke(C.greenD)
      doc.font('BS').fontSize(10.5).fillColor(C.char).text(`${i + 1}. ${t}`, L + 22, y, { width: CW - 22 })
      doc.font('B').fontSize(9.2).fillColor(C.ink).text(d, L + 22, doc.y + 1, { width: CW - 22 })
      if (url) doc.font('BS').fontSize(9).fillColor(C.greenD).text(label + ' ↗', L + 22, doc.y + 1, { link: url, underline: true })
      doc.y += 7
    })
    need(150); const ny = doc.y + 6
    doc.roundedRect(L, ny, CW, 140, 16).fill(C.char)
    doc.font('BS').fontSize(8).fillColor(C.greenL).text('YOUR COMPLIMENTARY ESTIMATE', L + 22, ny + 20, { characterSpacing: 1.3 })
    doc.font('H').fontSize(18).fillColor('#fff').text('Ready to plan your deck?', L + 22, ny + 36)
    doc.font('B').fontSize(10).fillColor('#d6d9d6').text('Measurements, a detailed estimate, a 2D layout and realistic 3D renderings. Call or text 613-639-1744, email hello@ottawadeckpro.ca, or scan the code.', L + 22, ny + 62, { width: CW - 170, lineGap: 1.5 })
    doc.font('BS').fontSize(10).fillColor(C.greenL).text('ottawadeckpro.ca/property-insights', L + 22, ny + 108, { link: SITE + '/property-insights?utm_source=report&utm_medium=pdf&utm_campaign=property_insights_2027', underline: true })
    doc.roundedRect(L + CW - 128, ny + 16, 108, 108, 10).fill('#fff'); doc.image(ASSET('qr.png'), L + CW - 122, ny + 22, { width: 96, height: 96 })
    doc.y = ny + 156
    need(120); const py = doc.y, phw = (CW - 12) / 3
    ;['frame', 'storey', 'bbq'].forEach((k, i) => { const x = L + i * (phw + 6); doc.save(); doc.roundedRect(x, py, phw, 84, 8).clip(); doc.image(img(k), x, py, { width: phw, height: 84, cover: [phw, 84], align: 'center', valign: 'center' }); doc.restore() })
    doc.y = py + 94
    p('Ottawa Deck Pro is family-owned in Stittsville, with more than 1,500 decks built, a mix of wood and Trex. 6930 Fallowfield Road, Ottawa, ON · 613-639-1744 · hello@ottawadeckpro.ca · ottawadeckpro.ca', { size: 9.5 })
    // appendix: assumptions
    h3('Appendix: cost assumptions used')
    need(100); let ay = doc.y
    ;[['Material', 0], ['Seal every', 110], ['Seal $/sq ft', 185], ['Cleaning $/sq ft/yr', 265], ['Repairs %/yr', 370], ['Lifespan range', 440]].forEach(([t, x]) => doc.font('BS').fontSize(7.2).fillColor(C.muted).text(t.toUpperCase(), L + x, ay, { characterSpacing: 0.4 }))
    ay += 13
    MAT.forEach((id) => { const a = { ...(OWN.materials || {})[id], ...(assume?.[id] || {}) }; doc.font('B').fontSize(8.6).fillColor(C.ink).text(MAT_LABEL[id], L, ay).text(a.sealEveryYears ? a.sealEveryYears + ' yrs' : 'n/a', L + 110, ay).text(a.sealPerSqFt ? '$' + a.sealPerSqFt : 'n/a', L + 185, ay).text('$' + (a.cleanPerSqFtYear || 0), L + 265, ay).text((a.repairsPctYear || 0) + '%', L + 370, ay).text(a.lifespan ? `${a.lifespan[0]} to ${a.lifespan[1]} yrs` : 'n/a', L + 440, ay); ay += 14 })
    doc.y = ay + 8
    p('Contains information licensed under the Open Government Licence – City of Ottawa. City of Ottawa Open Data Licence version 2.0: www.ottawa.ca/opendata', { size: 8, color: C.muted, link: 'https://www.ottawa.ca/opendata', after: 0.2 })
    p('Permit records come from City of Ottawa building permits issued July 2011 to October 2026 and may be incomplete. A permit is not proof the work was built. This report is not an official City of Ottawa document, a property inspection, a structural assessment, a certification or a title search. Condition results come from the homeowner\'s own answers. Pricing and cost comparisons are preliminary and illustrative, before tax, and subject to site conditions, design, structural requirements and final scope. Ottawa Deck Pro is not affiliated with the City of Ottawa.', { size: 8, color: C.muted })

    // ---------- page numbers ----------
    const range = doc.bufferedPageRange()
    for (let i = 1; i < range.count; i++) {
      doc.switchToPage(i)
      doc.page.margins.bottom = 0 // write the footer inside the margin without triggering a new page
      doc.moveTo(L, H - 46).lineTo(L + CW, H - 46).lineWidth(0.6).stroke(C.line)
      doc.font('B').fontSize(8).fillColor(C.muted).text('Ottawa Deck Pro · 613-639-1744 · ottawadeckpro.ca', L, H - 38, { width: CW / 2, lineBreak: false, link: SITE })
      doc.text(`Page ${i + 1} of ${range.count}`, L + CW / 2, H - 38, { width: CW / 2, align: 'right', lineBreak: false })
    }
    doc.end()
  })
}
