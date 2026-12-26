// DEVELOPMENT ONLY. A stand-in for the ODP CRM's public rentals API (handoff doc v1.1), used when ODP_CRM_API_URL is unset.
// It returns the doc's exact shapes and follows its pricing rules so the website can be built and tested before the CRM is live.
// It is never the source of truth: in production every price, date and booking comes from the CRM.
import fs from 'node:fs'
import crypto from 'node:crypto'

const SEED = JSON.parse(fs.readFileSync(new URL('./rentals-seed.json', import.meta.url), 'utf8'))
const HST = 0.13
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100
const money = (n) => '$' + r2(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
const quotes = new Map() // quoteToken -> { quote, expires }
export const requests = [] // received quote requests and waitlist sign-ups (tests read this)
const idem = new Map() // Idempotency-Key -> first response
let nextRequest = 1042

class ApiError extends Error { constructor(status, code, message, details = {}) { super(message); this.status = status; this.code = code; this.details = details } }
const fail = (status, code, message, details) => { throw new ApiError(status, code, message, details) }

const dateRe = /^\d{4}-\d{2}-\d{2}$/
const toUTC = (d) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd) }
const addDays = (d, n) => new Date(toUTC(d) + n * 86400000).toISOString().slice(0, 10)
const dow = (d) => new Date(toUTC(d)).getUTCDay() // 0 Sunday ... 5 Friday
const todayToronto = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date())
const longDate = (d) => new Date(toUTC(d)).toLocaleDateString('en-CA', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' })

const PUBLIC_CARD = ['slug', 'category', 'name', 'shortSpecs', 'cardImage', 'published', 'featured', 'sort', 'status', 'nextAvailableDate', 'bookingMode', 'pricingModel', 'displayPrices', 'longTermOffer', 'minimumRentalDays', 'protectionRequired', 'priceOnRequest', 'unitLabel', 'reservationDepositPercent', 'securityDeposit', 'priceNote', 'seo', 'updatedAt']
const product = (slug) => SEED.products.find((p) => p.slug === slug && p.published)
const strip = (p) => { const { _dev, ...rest } = p; return rest }
const card = (p) => Object.fromEntries(PUBLIC_CARD.filter((k) => k in p).map((k) => [k, p[k]]))

// ---------- availability ----------
function dayState(p, d) {
  const dev = p._dev || {}
  if (dev.comingSoon) return { state: 'unavailable', unitsFree: 0, reason: 'blocked' }
  if (dev.blockedThrough && d <= dev.blockedThrough) return { state: 'unavailable', unitsFree: 0, reason: 'blocked' }
  const total = dev.quantityBased ? dev.stock : dev.units
  const used = (dev.bookings || []).filter((b) => d >= b.from && d <= b.to && !(b.expires && b.expires < Date.now())).reduce((s, b) => s + b.units, 0)
  const free = Math.max(0, total - used)
  return free > 0 ? { state: 'available', unitsFree: free } : { state: 'unavailable', unitsFree: 0, reason: 'booked' }
}
function availability(p, from, to) {
  if (!dateRe.test(from || '') || !dateRe.test(to || '')) fail(422, 'validation_failed', 'from and to are required', { from: 'date', to: 'date' })
  const days = (toUTC(to) - toUTC(from)) / 86400000 + 1
  if (days < 1 || days > 120) fail(422, 'validation_failed', 'Range must be 1 to 120 days', { to: 'range' })
  const out = []
  for (let i = 0; i < days; i++) { const d = addDays(from, i); out.push({ date: d, ...dayState(p, d) }) }
  return { slug: p.slug, from, to, quantityBased: !!p._dev?.quantityBased, days: out }
}

// ---------- pricing ----------
// cheapest combination of fixed-length packages (1 day and up) covering `days`: longer is never cheaper
function cheapest(packages, days) {
  const blocks = packages.filter((k) => k.hours && k.hours >= 24 && !k.window).map((k) => ({ ...k, days: Math.round(k.hours / 24) }))
  const cost = [0], pick = [null]
  for (let d = 1; d <= days; d++) {
    let best = Infinity, choice = null
    for (const b of blocks) { const c = cost[Math.max(0, d - b.days)] + b.amount; if (c < best - 1e-9) { best = c; choice = b } }
    cost[d] = best; pick[d] = choice
  }
  const combo = []
  for (let d = days; d > 0;) { const b = pick[d]; combo.push(b); d = Math.max(0, d - b.days) }
  const counts = new Map(); for (const b of combo) counts.set(b.code, { b, n: (counts.get(b.code)?.n || 0) + 1 })
  const ordered = [...counts.values()].sort((a, b) => b.b.days - a.b.days)
  const label = ordered.map(({ b, n }) => (n > 1 ? `${n} x ` : '') + b.label).join(' + ')
  return { amount: r2(cost[days]), label, combo: ordered }
}
function isWeekend(q) {
  if (!q.startTime || !q.endTime) return false
  return dow(q.start) === 5 && q.startTime >= '15:00' && q.end === addDays(q.start, 3) && q.endTime < '08:00'
}
function legFee(model, units) {
  if (!model) return null
  if (model.model === 'flat') return model.amount
  if (model.model === 'tiers') { const t = model.tiers.find((x) => units <= x.upTo); if (t) return t.amount; const last = model.tiers[model.tiers.length - 1]; return r2(last.amount + model.overflowPerUnit * (units - last.upTo)) }
  return null // 'quote'
}
function tierLabel(model, units) {
  if (model.model !== 'tiers') return ''
  let lo = 1; for (const t of model.tiers) { if (units <= t.upTo) return `, ${lo} to ${t.upTo} panels`; lo = t.upTo + 1 }
  const last = model.tiers[model.tiers.length - 1]; return `, over ${last.upTo} panels (${money(last.amount)} + ${units - last.upTo} x ${money(model.overflowPerUnit)})`
}
// mock distance from the postal code: Ottawa urban FSAs about 18 km, K0A (rural) 30 km, anything else needs a custom quote
function distance(addr) {
  const pc = String(addr?.postalCode || '').toUpperCase().replace(/\s/g, '')
  if (!pc && !addr?.street) return { status: 'estimated', distanceKm: null, withinRadius: null }
  if (/^K0A/.test(pc)) return { status: 'estimated', distanceKm: 30, withinRadius: false }
  if (/^K[1-4][A-Z]/.test(pc)) return { status: 'estimated', distanceKm: 18.4, withinRadius: true }
  return { status: 'custom_quote', distanceKm: null, withinRadius: null }
}

function quote(body) {
  const p = product(body?.slug)
  if (!p) fail(404, 'not_found', 'Unknown product')
  const q = { ...body }
  const errs = {}
  if (!dateRe.test(q.start || '')) errs.start = 'required'
  if (!dateRe.test(q.end || '')) errs.end = 'required'
  if (Object.keys(errs).length) fail(422, 'validation_failed', 'Dates are required', errs)
  if (q.end < q.start) fail(422, 'validation_failed', 'End is before start', { end: 'before_start' })
  if (q.start < todayToronto()) fail(422, 'validation_failed', 'Start date is in the past', { start: 'past' })
  for (const k of ['startTime', 'endTime']) if (q[k] != null && !/^\d{2}:\d{2}$/.test(q[k])) fail(422, 'validation_failed', 'Bad time', { [k]: 'format' })
  let days = (toUTC(q.end) - toUTC(q.start)) / 86400000 + 1
  if (q.startTime && q.endTime) { const h = (toUTC(q.end) - toUTC(q.start)) / 3600000 + (Number(q.endTime.slice(0, 2)) * 60 + Number(q.endTime.slice(3)) - Number(q.startTime.slice(0, 2)) * 60 - Number(q.startTime.slice(3))) / 60; days = Math.max(1, Math.ceil(h / 24 - 1e-9)) }
  days = Math.max(days, p.minimumRentalDays || 1)
  if (days > 730) fail(422, 'validation_failed', 'Rental is too long for an online quote', { end: 'range' })

  const perUnit = p.pricingModel === 'per_unit_packages'
  let units = 1, linearFeetSupplied = null
  if (perUnit) {
    if (Number(q.linearFeet) > 0) { units = Math.ceil(Number(q.linearFeet) / p.unit.widthFeet - 1e-9); linearFeetSupplied = units * p.unit.widthFeet }
    else if (Number.isInteger(q.quantity) && q.quantity > 0) { units = q.quantity; linearFeetSupplied = units * p.unit.widthFeet }
    else fail(422, 'validation_failed', 'Enter linear feet or a number of panels', { linearFeet: 'required' })
    if (units > 2000) fail(422, 'validation_failed', 'Please request a custom quote for this size', { linearFeet: 'range' })
  }

  const lines = [], warnings = []
  const weekend = isWeekend(q) ? p.packages.find((k) => k.window) : null
  let rental, durationLabel, billDays = days, recurring = null, combo = null
  if (q.longTerm) {
    if (!p.longTermOffer) fail(422, 'validation_failed', 'No long-term contract for this product', { longTerm: 'not_offered' })
    const months = Math.max(p.longTermOffer.minimumMonths, Math.ceil(days / 30.4375 - 1e-9))
    const monthly = r2(units * p.longTermOffer.amount)
    rental = r2(monthly * months); durationLabel = `${months} months`
    recurring = { interval: 'month', amount: monthly, months, label: `${money(monthly)} per month for ${months} months` }
    lines.push({ code: 'rental', label: `Long-term contract, ${units} ${p.unitLabel}s x ${money(p.longTermOffer.amount)} x ${months} months`, amount: rental })
  } else {
    const c = cheapest(p.packages, days); combo = c.combo
    let unitPrice = c.amount; durationLabel = c.label
    if (weekend && weekend.amount <= c.amount) { unitPrice = weekend.amount; durationLabel = 'Weekend'; billDays = 1; combo = null }
    rental = r2(unitPrice * units)
    let label = durationLabel === 'Weekend' ? (p.packages.find((k) => k.code === '1d' && k.amount === weekend.amount) ? 'Weekend rental (1-day rate)' : 'Weekend rental') : `${durationLabel} rental`
    if (perUnit) label += `, ${units} ${p.unitLabel}s x ${money(unitPrice)}`
    if (p.minimumCharge && rental < p.minimumCharge) { rental = p.minimumCharge; label += ` (${money(p.minimumCharge)} minimum)` }
    lines.push({ code: 'rental', label, amount: rental })
  }
  const periods4w = Math.ceil(days / 28 - 1e-9)

  let addons = 0
  for (const a of Array.isArray(q.accessories) ? q.accessories : []) {
    const def = (p.accessories || []).find((x) => x.code === a?.code)
    if (!def) fail(422, 'validation_failed', 'Unknown add-on', { accessories: a?.code })
    if (!def.selectable) fail(422, 'validation_failed', 'This add-on is not available yet', { accessories: def.code })
    const qty = Math.max(1, Math.min(500, Number(a.qty) || 1))
    let amt, label
    if (def.per === 'day') { amt = def.amount * qty * billDays; label = `${def.name}${qty > 1 ? ' x ' + qty : ''}, ${billDays} day${billDays > 1 ? 's' : ''}` }
    else if (def.per === 'each per 4 weeks') { amt = def.amount * qty * periods4w; label = `${def.name} x ${qty}, ${periods4w > 1 ? periods4w + ' x ' : ''}4 weeks` }
    else if (def.per === 'panel per 4 weeks') { amt = def.amount * units * periods4w; label = `${def.name}, ${units} panels, ${periods4w > 1 ? periods4w + ' x ' : ''}4 weeks` }
    else { amt = def.amount * qty; label = `${def.name}${qty > 1 ? ' x ' + qty : ''}` }
    amt = r2(amt); addons += amt; lines.push({ code: def.code, label, amount: amt })
  }

  // damage waiver (percent of rental and add-ons, before transport) or own insurance
  let protection = null
  const dw = p.damageWaiver
  if (dw?.required) {
    const pr = q.protection
    if (!pr || !['waiver', 'own_insurance'].includes(pr.choice)) fail(422, 'validation_failed', 'Choose the damage waiver or your own insurance', { protection: 'required' })
    if (pr.choice === 'own_insurance') { if (!dw.ownInsuranceAllowed) fail(422, 'validation_failed', 'Own insurance not accepted', { protection: 'own_insurance' }); protection = { choice: 'own_insurance', approvalRequired: true } }
    else {
      const lvl = dw.levels.find((l) => l.code === (pr.level || dw.levels.find((x) => x.default)?.code))
      if (!lvl) fail(422, 'validation_failed', 'Unknown waiver level', { protection: 'level' })
      const amt = r2((rental + addons) * lvl.percent / 100)
      lines.push({ code: 'waiver', label: `Damage waiver, ${lvl.name.split(' ')[0].toLowerCase()} (${lvl.percent}% of rental)`, amount: amt })
      protection = { choice: 'waiver', level: lvl.code }
    }
  }

  // transport, each leg on its own
  const t = p.transport || {}
  const legs = { delivery: q.transport?.delivery || 'customer', pickup: q.transport?.pickup || 'customer' }
  if (legs.delivery === 'customer' && !t.customerPickupAllowed) fail(422, 'validation_failed', 'Delivery is required for this product', { transport: 'delivery' })
  if (legs.pickup === 'customer' && !t.customerReturnAllowed) fail(422, 'validation_failed', 'Pickup is required for this product', { transport: 'pickup' })
  const anyOdp = legs.delivery === 'odp' || legs.pickup === 'odp'
  let tstatus = { status: anyOdp ? 'estimated' : 'included', distanceKm: null, withinRadius: null }
  if (anyOdp) {
    const dist = distance(q.deliveryAddress)
    tstatus = dist
    const modelQuote = ['delivery', 'pickup'].some((leg) => legs[leg] === 'odp' && legFee(t[leg], units) == null)
    if (dist.status === 'custom_quote' || modelQuote) tstatus = { ...dist, status: 'custom_quote' }
    else for (const leg of ['delivery', 'pickup']) {
      if (legs[leg] !== 'odp') continue
      lines.push({ code: leg, label: (leg === 'delivery' ? 'Delivery' : 'Pickup') + tierLabel(t[leg], units), amount: legFee(t[leg], units) })
      if (dist.distanceKm && dist.distanceKm > t.radiusKm) { const km = Math.ceil(dist.distanceKm - t.radiusKm); lines.push({ code: leg + '_distance', label: `${leg === 'delivery' ? 'Delivery' : 'Pickup'} distance beyond ${t.radiusKm} km, ${km} km x ${money(t.perKmBeyond)}`, amount: r2(km * t.perKmBeyond) }) }
    }
  }

  for (const code of Array.isArray(q.services) ? q.services : []) {
    const s = (p.services || []).find((x) => x.code === code)
    if (!s) fail(422, 'validation_failed', 'Unknown service', { services: code })
    if (s.model === 'per_unit_min') { const raw = r2(s.perUnit * units); const amt = Math.max(raw, s.minimum); lines.push({ code, label: raw < s.minimum ? `${s.name} (${money(s.minimum)} minimum)` : `${s.name}, ${units} ${p.unitLabel}s x ${money(s.perUnit)}`, amount: r2(amt) }) }
    else if (s.model === 'flat') lines.push({ code, label: s.name, amount: s.amount })
    else warnings.push(`${s.name}: priced after we confirm your address`)
  }

  const subtotal = r2(lines.reduce((s, l) => s + l.amount, 0))
  const hst = r2(subtotal * HST), totalWithHst = r2(subtotal + hst)
  // availability over the requested period
  let available = true, firstBlocked = null
  for (let i = 0; i < Math.round((toUTC(q.end) - toUTC(q.start)) / 86400000) + 1; i++) { const d = addDays(q.start, i); const s = dayState(p, d); if (s.state !== 'available' || s.unitsFree < units) { available = false; firstBlocked = firstBlocked || d } }
  const next = p._dev?.blockedThrough ? addDays(p._dev.blockedThrough, 1) : null
  const availabilityNote = available ? null : p._dev?.comingSoon ? 'Coming soon. Request a quote or join the waitlist.' : next && firstBlocked <= p._dev.blockedThrough ? `Available from ${longDate(next)}.` : 'Not available for these dates.'
  let runHours = null, afterReturnCharges = []
  if (p.runHours) {
    const inc = durationLabel === 'Weekend' ? p.runHours.includedPerWeekend : (combo || []).reduce((s, { b, n }) => s + n * (b.code === '1w' ? p.runHours.includedPerWeek : b.code === '4w' ? p.runHours.includedPer4Weeks : p.runHours.includedPerDay), 0)
    runHours = { included: inc, overagePerHour: p.runHours.overagePerHour }
    afterReturnCharges.push({ code: 'run_hours', label: `Hours over ${inc} on the meter, ${money(p.runHours.overagePerHour)} per hour` })
  }
  if (p.fuelPolicy?.applies) afterReturnCharges.unshift({ code: 'fuel', label: 'Fuel used, billed per litre at market rate' })

  const out = {
    quoteToken: 'q_' + crypto.randomBytes(12).toString('base64url'),
    expiresAt: new Date(Date.now() + 30 * 60000).toISOString(),
    slug: p.slug, units: perUnit ? units : 1, unitLabel: p.unitLabel || null, linearFeetSupplied,
    durationLabel, lines, subtotal, hst, totalWithHst, recurring,
    longTermOption: p.longTermOffer && !q.longTerm ? { label: `${p.longTermOffer.label}: ${money(p.longTermOffer.amount)} per ${p.unitLabel} per month`, monthly: r2(units * p.longTermOffer.amount), minimumMonths: p.longTermOffer.minimumMonths } : null,
    reservationDeposit: r2(totalWithHst * p.reservationDepositPercent / 100),
    securityDeposit: p.securityDeposit ?? null,
    securityDepositNote: p.securityDeposit == null ? 'Set by our office for your project' : null,
    protection, runHours, afterReturnCharges,
    available, availabilityNote,
    bookingMode: protection?.choice === 'own_insurance' && p.bookingMode === 'reserve' ? 'approval' : p.bookingMode,
    transport: tstatus, warnings,
  }
  quotes.set(out.quoteToken, { quote: out, expires: Date.now() + 30 * 60000, slug: p.slug, start: q.start, end: q.end, units: perUnit ? units : 1, body: JSON.parse(JSON.stringify(body)) })
  return out
}

function request(body) {
  const errs = {}
  if (!['quote', 'waitlist'].includes(body?.type)) errs.type = 'required'
  if (!product(body?.slug)) errs.slug = 'unknown'
  const c = body?.customer || {}
  if (!String(c.name || '').trim()) errs['customer.name'] = 'required'
  if (!String(c.email || '').trim() && !String(c.phone || '').trim()) errs['customer.email'] = 'email_or_phone'
  if (c.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email)) errs['customer.email'] = 'format'
  if (Object.keys(errs).length) fail(422, 'validation_failed', 'Please check the highlighted fields', errs)
  if (body.quoteToken) { const q = quotes.get(body.quoteToken); if (!q || q.expires < Date.now()) fail(410, 'quote_expired', 'Quote expired') }
  const requestId = 'RQ-' + nextRequest++
  requests.push({ requestId, receivedAt: new Date().toISOString(), ...body })
  if (process.env.RENTALS_MOCK_OUTBOX) { try { fs.mkdirSync(process.env.RENTALS_MOCK_OUTBOX, { recursive: true }); fs.writeFileSync(`${process.env.RENTALS_MOCK_OUTBOX}/${requestId}.json`, JSON.stringify({ requestId, ...body }, null, 2)) } catch {} }
  return { requestId, status: 'received' }
}

// ---------- Phase 2 (dev only): holds, agreement, uploads, reservations ----------
/** The CRM's online booking switch (dev): open by default here; tests close it. */
export const bookingSwitch = { open: true, message: 'Online booking opens soon. Call or text us to reserve.' }
export const holds = new Map(), uploads = new Map(), reservations = new Map()
let nextRes = 1
export const agreementMock = { templateId: 'heavy-equipment', version: '2027-03-01.1', status: 'draft', title: 'Heavy Equipment Rental Agreement', html: '<h2>Heavy Equipment Rental Agreement</h2><p>Sample terms for local testing only.</p><ul><li>Damage and loss</li><li>Fuel</li><li>Late returns</li></ul>', summary: ['Damage and loss', 'Fuel', 'Late returns'] }
function hold(body) {
  if (!bookingSwitch.open) fail(409, 'booking_closed', 'Online booking is closed')
  const t = quotes.get(body?.quoteToken)
  if (!t || t.expires < Date.now()) fail(410, 'quote_expired', 'Quote expired')
  const p = product(t.slug)
  if (!['reserve', 'approval'].includes(p.bookingMode)) fail(403, 'booking_disabled', 'Online booking is off for this product')
  const fresh = quote(t.body)
  if (fresh.totalWithHst !== t.quote.totalWithHst) fail(409, 'price_changed', 'The price changed', { quote: fresh })
  if (!fresh.available) fail(409, 'not_available', 'Not available', { nextAvailable: p._dev?.blockedThrough ? addDays(p._dev.blockedThrough, 1) : null })
  const holdId = 'h_' + crypto.randomBytes(8).toString('hex'), expires = Date.now() + 15 * 60000
  p._dev.bookings = p._dev.bookings || []
  p._dev.bookings.push({ from: t.start, to: t.end, units: t.units, holdId, expires })
  holds.set(holdId, { holdId, slug: p.slug, start: t.start, end: t.end, units: t.units, expires, used: false })
  return { holdId, expiresAt: new Date(expires).toISOString(), quote: fresh }
}
function release(id) {
  const h = holds.get(id); if (!h) fail(404, 'not_found', 'Unknown hold')
  const p = product(h.slug); p._dev.bookings = (p._dev.bookings || []).filter((b) => b.holdId !== id); holds.delete(id)
  return null
}
function upload(body) {
  const raw = body?._raw ? Buffer.from(body._raw) : Buffer.alloc(0)
  const text = raw.toString('latin1')
  const name = (/filename="([^"]*)"/.exec(text) || [])[1] || ''
  if (!/name="purpose"\r\n\r\ncoi/.test(text)) fail(422, 'validation_failed', 'purpose must be coi', { purpose: 'required' })
  if (!/\.(pdf|jpe?g|png)$/i.test(name)) fail(422, 'validation_failed', 'File type', { file: 'type' })
  if (raw.length > 10 * 1024 * 1024) fail(422, 'validation_failed', 'File size', { file: 'size' })
  const uploadId = 'up_' + crypto.randomBytes(6).toString('hex')
  uploads.set(uploadId, { uploadId, fileName: name })
  return { uploadId, fileName: name, expiresAt: new Date(Date.now() + 2 * 3600000).toISOString() }
}
function reserve(body, headers) {
  const h = holds.get(body?.holdId)
  if (!h || h.expires < Date.now()) fail(410, 'hold_expired', 'Hold expired')
  if (h.used) fail(409, 'hold_used', 'This hold already has a reservation')
  const t = quotes.get(body.quoteToken)
  if (!t || t.expires < Date.now()) fail(410, 'quote_expired', 'Quote expired')
  if (t.start !== h.start || t.end !== h.end || t.units !== h.units) fail(422, 'validation_failed', 'Quote does not match the hold', { quoteToken: 'mismatch' })
  const errs = {}
  if (!body.customer?.name) errs['customer.name'] = 'required'
  if (!body.agreement?.signature || !(body.agreement.signature.png || body.agreement.signature.text)) errs['agreement.signature'] = 'required'
  if (body.agreement?.version !== agreementMock.version) errs['agreement.version'] = 'stale'
  if (body.protection?.choice === 'own_insurance' && !uploads.has(body.protection.coiUploadId)) errs['protection.coiUploadId'] = 'required'
  if (!/^https?:\/\//.test(body.returnBaseUrl || '')) errs.returnBaseUrl = 'required'
  if (Object.keys(errs).length) fail(422, 'validation_failed', 'Please check the highlighted fields', errs)
  h.used = true
  const p = product(h.slug)
  const reference = `RZ-${new Date().getUTCFullYear()}-${String(nextRes++).padStart(4, '0')}`
  const approval = p.bookingMode === 'approval' || body.protection?.choice === 'own_insurance'
  const statusToken = 'st_' + crypto.randomBytes(10).toString('hex')
  const r = { reference, statusToken, status: approval ? 'awaiting_approval' : 'awaiting_payment', productName: p.name, start: h.start, end: h.end, quote: t.quote, body, headers, paidAt: null }
  reservations.set(reference, r)
  return { reference, status: r.status, statusToken, payment: approval ? null : { checkoutUrl: `${body.returnBaseUrl}/rentals/booking/confirmed?ref=${reference}&token=${statusToken}`, expiresAt: new Date(Date.now() + 30 * 60000).toISOString() } }
}
function status(ref, token) {
  const r = reservations.get(ref)
  if (!r || r.statusToken !== token) fail(404, 'not_found', 'Unknown reservation')
  if (r.status === 'awaiting_payment' && process.env.RENTALS_MOCK_AUTOPAY !== '0') r.status = 'confirmed' // the mock "pays" on the first status check
  const paid = r.status === 'confirmed' ? r.quote.reservationDeposit : 0
  return { reference: r.reference, status: r.status, productName: r.productName, start: r.start, end: r.end, paid, balance: r2(r.quote.totalWithHst - paid), agreementPdfUrl: r.status === 'confirmed' ? 'https://example.com/agreement-' + r.reference + '.pdf' : null, testMode: true }
}

/** Same contract as the CRM over HTTP: returns { status, body }. Errors use the doc's error shape. */
export async function call(method, path, body, headers = {}) {
  try {
    const key = headers['Idempotency-Key']
    if (method === 'POST' && key && idem.has(key)) return idem.get(key)
    const u = new URL(path, 'http://mock')
    let out
    if (method === 'GET' && u.pathname === '/rentals/products') out = { categories: SEED.categories, products: SEED.products.filter((p) => p.published).map(card), booking: { ...bookingSwitch } }
    else if (method === 'GET' && /^\/rentals\/products\/[a-z0-9-]+\/availability$/.test(u.pathname)) { const p = product(u.pathname.split('/')[3]); if (!p) fail(404, 'not_found', 'Unknown product'); out = availability(p, u.searchParams.get('from'), u.searchParams.get('to')) }
    else if (method === 'GET' && /^\/rentals\/products\/[a-z0-9-]+$/.test(u.pathname)) { const p = product(u.pathname.split('/')[3]); if (!p) fail(404, 'not_found', 'Unknown product'); out = { ...strip(p), booking: { ...bookingSwitch } } }
    else if (method === 'POST' && u.pathname === '/rentals/quote') out = quote(body)
    else if (method === 'POST' && u.pathname === '/rentals/requests') out = request(body)
    else if (method === 'POST' && u.pathname === '/rentals/holds') out = hold(body)
    else if (method === 'DELETE' && /^\/rentals\/holds\/[\w-]+$/.test(u.pathname)) { release(u.pathname.split('/')[3]); return { status: 204, body: null } }
    else if (method === 'GET' && /^\/rentals\/agreements\/[a-z0-9-]+$/.test(u.pathname)) { if (!product(u.pathname.split('/')[3])) fail(404, 'not_found', 'Unknown product'); out = agreementMock }
    else if (method === 'POST' && u.pathname === '/rentals/uploads') out = upload(body)
    else if (method === 'POST' && u.pathname === '/rentals/reservations') out = reserve(body, headers)
    else if (method === 'GET' && /^\/rentals\/reservations\/[\w-]+$/.test(u.pathname)) out = status(u.pathname.split('/')[3], u.searchParams.get('token'))
    else fail(404, 'not_found', 'Unknown endpoint')
    const res = { status: method === 'POST' && /^\/rentals\/(requests|holds|uploads|reservations)$/.test(u.pathname) ? 201 : 200, body: out }
    if (method === 'POST' && key) idem.set(key, res)
    return res
  } catch (e) {
    if (e instanceof ApiError) return { status: e.status, body: { error: { code: e.code, message: e.message, details: e.details } } }
    return { status: 500, body: { error: { code: 'server_error', message: String(e.message), details: {} } } }
  }
}
export const _seed = SEED
