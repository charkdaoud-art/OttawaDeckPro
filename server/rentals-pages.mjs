// Rentals page templates (handoff doc v1.1). Rendered by the Node server on each visit from CRM data. The website owns only the design:
// every name, photo, spec, price, deposit, status and date below comes from the CRM response passed in. Never hard-code product content here.
const PHONE = '613-639-1744'
const ORIGIN = 'https://www.ottawadeckpro.ca'

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
export const money = (n, cents = false) => { const v = Number(n || 0); const s = cents || v % 1 ? v.toFixed(2) : v.toFixed(0); return '$' + s.replace(/\B(?=(\d{3})+(?!\d))/g, ',') }
const longDate = (d) => { if (!d) return ''; const [y, m, dd] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString('en-CA', { timeZone: 'UTC', month: 'long', day: 'numeric' }) + (y !== new Date().getFullYear() ? ', ' + y : '') }
/** CRM-authored HTML: keep simple formatting tags only, drop everything else (scripts, styles, attributes, event handlers). */
export function safeHtml(h) {
  return String(h || '').replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?([a-z0-9]+)(\s[^>]*)?>/gi, (m, tag) => /^(p|br|strong|b|em|i|ul|ol|li|h3|h4)$/i.test(tag) ? m.replace(/\s[^>]*>/, '>').replace(/<(\/?)(\w+)[^>]*>/, '<$1$2>') : '')
}
/** Agreement text from the CRM: the same idea as safeHtml with headings, lists and tables kept, every attribute dropped. */
export function safeDocHtml(h) {
  return String(h || '').replace(/<(script|style|iframe|object|embed|svg|math)[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/?([a-z0-9]+)(\s[^>]*)?>/gi, (m, tag) => /^(p|br|hr|strong|b|em|i|u|ul|ol|li|h2|h3|h4|h5|table|thead|tbody|tr|th|td|small|blockquote)$/i.test(tag) ? m.replace(/<(\/?)(\w+)[^>]*>/, '<$1$2>') : '')
}
const plain = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const arrow = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10m0 0L9 4m4 4l-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const draftTag = (o) => (o && o.draft ? ' <span class="rent-draft" title="Draft terms, not yet final">Draft</span>' : '')

export function badge(p) {
  if (p.status === 'available') return '<span class="rent-badge rent-badge-ok">Available</span>'
  if (p.status === 'limited') return '<span class="rent-badge rent-badge-limited">Limited availability</span>'
  if (p.status === 'coming_soon') return '<span class="rent-badge rent-badge-soon">Coming soon</span>'
  return `<span class="rent-badge rent-badge-off">${p.nextAvailableDate ? 'Next available ' + esc(longDate(p.nextAvailableDate)) : 'Currently unavailable'}</span>`
}
const perUnit = (p) => (p.unitLabel ? `<span class="rent-per">/${esc(p.unitLabel)}</span>` : '')
function priceList(p, { stale, compact = false } = {}) {
  if (stale) return `<p class="rent-price-off">Call ${PHONE} or request a quote</p>`
  if (p.priceOnRequest || !p.displayPrices?.length) return '<p class="rent-price-off">Price on request</p>'
  const items = (compact ? p.displayPrices.filter((x) => x.code !== '4h').slice(0, 3) : p.displayPrices)
  return `<dl class="rent-prices${compact ? ' rent-prices-compact' : ''}">${items.map((x) => `<div><dt>${esc(x.label)}</dt><dd>${money(x.amount)}${perUnit(p)}</dd></div>`).join('')}</dl>`
}
const href = (slug) => '/rentals/' + slug
/** CRM 'per' values ('day', 'rental', 'panel per month', 'each per 4 weeks') as plain English after an amount */
export const perText = (per) => (!per ? '' : /^(each|per)\b/.test(per) ? per : 'per ' + per)

export function cardHtml(p, { stale = false } = {}) {
  const img = p.cardImage || {}
  return `<article class="rent-card group">
  <a href="${href(p.slug)}" class="rent-card-media" aria-hidden="true" tabindex="-1">${img.url ? `<img src="${esc(img.url)}" alt="" width="${esc(img.width || 800)}" height="${esc(img.height || 600)}" loading="lazy" class="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]">` : ''}${badge(p)}</a>
  <div class="flex flex-1 flex-col p-5 sm:p-6">
    <h3 class="font-display text-[19px] font-bold leading-snug"><a href="${href(p.slug)}" class="hover:text-bronze-dark">${esc(p.name)}</a></h3>
    ${p.shortSpecs?.length ? `<ul class="rent-specs">${p.shortSpecs.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    <div class="mt-4">${priceList(p, { stale, compact: true })}</div>
    ${!stale && p.longTermOffer ? `<p class="mt-2 text-[13px] text-graphite/70">${esc(p.longTermOffer.label)}: ${money(p.longTermOffer.amount)} ${esc(perText(p.longTermOffer.per))}</p>` : ''}
    <div class="mt-auto flex flex-wrap gap-2 pt-5">
      <a href="${href(p.slug)}" class="btn btn-dark !px-5 !py-2.5">View details</a>
      <a href="${href(p.slug)}#quote" class="btn btn-outline !px-5 !py-2.5">${p.status === 'coming_soon' || p.bookingMode === 'request' ? 'Request a quote' : 'Check availability'}</a>
    </div>
  </div>
</article>`
}

function chips(categories, active) {
  return `<nav aria-label="Rental categories" class="rent-chips">
  <a href="/rentals" class="chip${!active ? ' chip-on' : ''}">All equipment</a>
  ${categories.map((c) => `<a href="/rentals/${esc(c.slug)}" class="chip${active === c.slug ? ' chip-on' : ''}">${esc(c.name)}</a>`).join('')}
</nav>`
}
const staleNote = (stale) => (stale ? `<div class="mx-auto max-w-[1440px] px-5 lg:px-10"><p class="rent-stale">Live prices and availability are temporarily unavailable. Call ${PHONE} or request a quote and we'll get back to you.</p></div>` : '')

const HOW = [['Pick your equipment and dates', 'Browse the catalogue and choose when you need it.'], ['See your price instantly', 'Rental, delivery, add-ons and HST, line by line. No contact details needed.'], ['Request or reserve', 'Send the quote to our team, or join the waitlist for equipment that is coming soon.'], ['We deliver, or you pick up', 'Delivery and pickup across Ottawa, or collect and return it yourself.']]

export function marketplace({ catalogue, stale }) {
  const cats = [...(catalogue.categories || [])].sort((a, b) => a.sort - b.sort)
  const prods = [...(catalogue.products || [])].filter((p) => p.published).sort((a, b) => a.sort - b.sort)
  const featured = prods.filter((p) => p.featured).slice(0, 3)
  const fencing = prods.find((p) => p.pricingModel === 'per_unit_packages')
  const main = `
<section class="relative isolate overflow-hidden bg-charcoal pb-14 pt-28 text-ivory lg:pb-20 lg:pt-36">
  <div class="rent-hero-glow" aria-hidden="true"></div>
  <div class="mx-auto max-w-[1440px] px-5 lg:px-10">
    <p class="eyebrow text-bronze-light">Ottawa Deck Pro Rentals</p>
    <h1 class="mt-5 max-w-4xl font-display text-[clamp(2.2rem,5vw,4.4rem)] font-extrabold leading-[1.02] tracking-[-0.02em]">Professional Equipment. <span class="text-bronze-light">Ready for Your Next Project.</span></h1>
    <p class="mt-5 max-w-2xl text-[16px] leading-relaxed text-ivory/75 sm:text-[18px]">Equipment, trailer, temporary fencing and outdoor wellness rentals delivered across Ottawa and surrounding communities.</p>
    <div class="mt-8 flex flex-wrap gap-3">
      <a href="#catalogue" class="btn btn-primary">Browse equipment ${arrow}</a>
      ${fencing ? `<a href="${href(fencing.slug)}#quote" class="btn btn-ghost-light">Fencing price calculator</a>` : ''}
    </div>
    <ul class="rent-trust">
      <li>Instant online pricing</li><li>Delivery and pickup across Ottawa</li><li>Free if you collect and return it</li>
    </ul>
  </div>
</section>
${staleNote(stale)}
<section id="catalogue" class="bg-ivory py-12 lg:py-16">
  <div class="mx-auto max-w-[1440px] px-5 lg:px-10">
    ${chips(cats)}
    ${featured.length ? `<div class="mt-10"><p class="eyebrow text-bronze">Featured rentals</p><div class="rent-grid mt-5">${featured.map((p) => cardHtml(p, { stale })).join('')}</div></div>` : ''}
    ${cats.map((c) => { const list = prods.filter((p) => p.category === c.slug); return list.length ? `<div class="mt-14" id="cat-${esc(c.slug)}"><div class="flex flex-wrap items-end justify-between gap-3"><h2 class="font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-bold">${esc(c.name)}</h2><a href="/rentals/${esc(c.slug)}" class="text-[14px] font-semibold text-bronze-dark hover:underline">View all ${esc(c.name.toLowerCase())}</a></div><div class="rent-grid mt-5">${list.map((p) => cardHtml(p, { stale })).join('')}</div></div>` : '' }).join('')}
    <p class="mt-10 text-[13px] text-graphite/60">All prices are in Canadian dollars and exclude HST. Photos marked representative show similar equipment.</p>
  </div>
</section>
${howItWorks()}
${helpBand()}`
  return main
}
function howItWorks() {
  return `<section class="bg-white py-12 lg:py-16"><div class="mx-auto max-w-[1440px] px-5 lg:px-10">
  <p class="eyebrow text-bronze">How renting works</p>
  <h2 class="mt-3 font-display text-[clamp(1.6rem,2.8vw,2.3rem)] font-bold">From first price to delivery.</h2>
  <ol class="rent-steps mt-8">${HOW.map(([t, d], i) => `<li><span>${i + 1}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join('')}</ol>
</div></section>`
}
function helpBand() {
  return `<section class="bg-charcoal py-12 text-ivory lg:py-16"><div class="mx-auto flex max-w-[1440px] flex-col gap-6 px-5 lg:flex-row lg:items-center lg:justify-between lg:px-10">
  <div><h2 class="font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-bold">Not sure what you need?</h2><p class="mt-2 max-w-xl text-ivory/70">Tell us about the job and we'll recommend the right equipment.</p></div>
  <div class="flex flex-wrap gap-3"><a href="tel:6136391744" class="btn btn-primary">Call ${PHONE}</a><a href="mailto:hello@ottawadeckpro.ca?subject=Rental%20question" class="btn btn-ghost-light">Email us</a></div>
</div></section>`
}

export function categoryPage({ catalogue, category, stale }) {
  const cats = [...(catalogue.categories || [])].sort((a, b) => a.sort - b.sort)
  const list = (catalogue.products || []).filter((p) => p.published && p.category === category.slug).sort((a, b) => a.sort - b.sort)
  return `
<section class="relative isolate overflow-hidden bg-charcoal pb-12 pt-28 text-ivory lg:pb-16 lg:pt-36">
  <div class="rent-hero-glow" aria-hidden="true"></div>
  <div class="mx-auto max-w-[1440px] px-5 lg:px-10">
    ${crumbs([['Rentals', '/rentals'], [category.name]])}
    <h1 class="mt-5 font-display text-[clamp(2rem,4.4vw,3.6rem)] font-extrabold leading-[1.04] tracking-[-0.02em]">${esc(category.name)}</h1>
    <p class="mt-4 max-w-2xl text-ivory/75">${list.length} rental${list.length === 1 ? '' : 's'} available to price online, with delivery and pickup across Ottawa.</p>
  </div>
</section>
${staleNote(stale)}
<section class="bg-ivory py-12 lg:py-16"><div class="mx-auto max-w-[1440px] px-5 lg:px-10">
  ${chips(cats, category.slug)}
  <div class="rent-grid mt-8">${list.map((p) => cardHtml(p, { stale })).join('') || '<p>No rentals in this category yet.</p>'}</div>
  <p class="mt-10 text-[13px] text-graphite/60">All prices are in Canadian dollars and exclude HST.</p>
</div></section>
${howItWorks()}
${helpBand()}`
}

function crumbs(items) {
  return `<nav aria-label="Breadcrumb" class="text-[13px] text-ivory/60"><ol class="flex flex-wrap gap-2">${items.map(([l, u], i) => `<li>${u ? `<a href="${esc(u)}" class="hover:text-ivory">${esc(l)}</a>` : `<span class="text-ivory/85">${esc(l)}</span>`}${i < items.length - 1 ? ' <span aria-hidden="true">/</span>' : ''}</li>`).join('')}</ol></nav>`
}

/** Everything the quote panel needs, passed to assets/rentals.js (no prices are computed in the browser). */
function panelData(p) {
  const pick = (o, ks) => Object.fromEntries(ks.filter((k) => o && k in o).map((k) => [k, o[k]]))
  return {
    slug: p.slug, name: p.name, category: p.category, bookingMode: p.bookingMode, status: p.status, nextAvailableDate: p.nextAvailableDate,
    pricingModel: p.pricingModel, unit: p.unit || null, unitLabel: p.unitLabel || null, minimumRentalDays: p.minimumRentalDays || 1,
    longTermOffer: p.longTermOffer || null, hasWindowPackage: (p.packages || []).some((k) => k.window), hasHourPackage: (p.packages || []).some((k) => k.hours && k.hours < 24),
    accessories: (p.accessories || []).map((a) => pick(a, ['code', 'name', 'amount', 'per', 'selectable', 'note'])),
    services: (p.services || []).map((s) => pick(s, ['code', 'name', 'model', 'perUnit', 'minimum', 'amount', 'optional', 'defaultSelected'])),
    transport: pick(p.transport || {}, ['customerPickupAllowed', 'customerReturnAllowed', 'customerTransportNote', 'radiusKm']),
    damageWaiver: p.damageWaiver?.required ? { required: true, ownInsuranceAllowed: !!p.damageWaiver.ownInsuranceAllowed, levels: (p.damageWaiver.levels || []).map((l) => pick(l, ['code', 'name', 'percent', 'customerShare', 'default'])) } : null,
    requirements: (p.requirements || []).map((r) => pick(r, ['code', 'label', 'required', 'appliesTo', 'help'])),
    // shown again at the agreement step: the CRM's own wording, cleaned
    terms: { cancellation: safeHtml(p.cancellationPolicy?.text), fuel: p.fuelPolicy?.applies ? esc(p.fuelPolicy.text || '') : '', runHours: p.runHours?.note ? esc(p.runHours.note) : '', coi: safeHtml(p.damageWaiver?.coiRequirementsText) },
  }
}

function transportInfo(p) {
  const t = p.transport || {}
  const leg = (m) => !m ? '' : m.model === 'flat' ? `${money(m.amount)} each way` : m.model === 'tiers' ? `<table class="rent-tiers"><thead><tr><th>${esc(p.unitLabel ? p.unitLabel[0].toUpperCase() + p.unitLabel.slice(1) + 's' : 'Units')}</th><th>Each way</th></tr></thead><tbody>${m.tiers.map((x, i) => `<tr><td>${i ? m.tiers[i - 1].upTo + 1 : 1} to ${x.upTo}</td><td>${money(x.amount)}</td></tr>`).join('')}<tr><td>Over ${m.tiers[m.tiers.length - 1].upTo}</td><td>${money(m.tiers[m.tiers.length - 1].amount)} + ${money(m.overflowPerUnit)} per ${esc(p.unitLabel || 'unit')}</td></tr></tbody></table>` : 'Priced after we confirm your address'
  return `<div class="rent-block"><h3>Delivery and pickup</h3>
  <div class="mt-2 text-[15px] text-graphite/80">${t.delivery?.model === 'tiers' ? leg(t.delivery) : `<p>Delivery: ${leg(t.delivery)}. Pickup: ${leg(t.pickup)}.</p>`}
  ${t.radiusKm ? `<p class="mt-2">Delivery fees cover ${esc(t.radiusKm)} km from our yard${t.perKmBeyond ? `; farther addresses add ${money(t.perKmBeyond, true)} per km each way, shown in your quote` : ''}.</p>` : ''}
  ${t.customerPickupAllowed ? `<p class="mt-2">Prefer to collect it? Customer pickup and return are free. ${esc(t.customerTransportNote || '')}</p>` : ''}</div></div>`
}

export function productPage({ p, catalogue, stale }) {
  const cat = (catalogue?.categories || []).find((c) => c.slug === p.category)
  const gallery = p.gallery?.length ? p.gallery : p.cardImage ? [p.cardImage] : []
  const rep = gallery.some((g) => g.representative)
  const related = (p.related || []).map((s) => (catalogue?.products || []).find((x) => x.slug === s && x.published)).filter(Boolean)
  const dw = p.damageWaiver
  const waitlist = p.status !== 'available' && p.status !== 'limited'
  const data = JSON.stringify(panelData(p)).replace(/</g, '\\u003c')
  return `
<section class="relative isolate overflow-hidden bg-charcoal pb-10 pt-24 text-ivory lg:pb-14 lg:pt-32">
  <div class="rent-hero-glow" aria-hidden="true"></div>
  <div class="mx-auto max-w-[1440px] px-5 lg:px-10">
    ${crumbs([['Rentals', '/rentals'], ...(cat ? [[cat.name, '/rentals/' + cat.slug]] : []), [p.name]])}
    <div class="mt-6 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
      <div>
        <div class="rent-gallery" data-rent-gallery>
          ${gallery.length ? `<img src="${esc(gallery[0].url)}" alt="${esc(gallery[0].alt)}" width="${esc(gallery[0].width || 1600)}" height="${esc(gallery[0].height || 1200)}" class="rent-gallery-main" data-rent-main fetchpriority="high">` : ''}
          ${gallery.length > 1 ? `<div class="rent-thumbs">${gallery.map((g, i) => `<button type="button" data-rent-thumb="${esc(g.url)}" data-alt="${esc(g.alt)}" aria-label="Show photo ${i + 1}"${i === 0 ? ' aria-current="true"' : ''}><img src="${esc(g.thumbUrl || g.url)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
        </div>
        ${rep ? '<p class="mt-3 text-[12.5px] text-ivory/55">Representative photo. The equipment you rent may look different.</p>' : ''}
      </div>
      <div>
        <div class="flex flex-wrap gap-2">${badge(p)}${cat ? `<span class="rent-badge rent-badge-cat">${esc(cat.name)}</span>` : ''}</div>
        <h1 class="mt-4 font-display text-[clamp(1.9rem,3.6vw,3rem)] font-extrabold leading-[1.05] tracking-[-0.02em]">${esc(p.name)}</h1>
        ${p.shortSpecs?.length ? `<ul class="rent-specs rent-specs-light mt-4">${p.shortSpecs.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
        <div class="rent-price-card mt-6">${priceList(p, { stale })}
          ${!stale && p.longTermOffer ? `<p class="mt-3 text-[14px] text-ivory/75"><strong class="text-ivory">${esc(p.longTermOffer.label)}:</strong> ${money(p.longTermOffer.amount, true)} ${esc(perText(p.longTermOffer.per))}</p>` : ''}
          ${!stale && p.priceNote ? `<p class="mt-3 text-[13px] text-ivory/60">${esc(p.priceNote)}</p>` : ''}
          ${!stale ? `<p class="mt-2 text-[13px] text-ivory/60">${p.reservationDepositPercent ? `${esc(p.reservationDepositPercent)}% reservation deposit, applied to your rental.` : ''}${p.securityDeposit ? ` ${money(p.securityDeposit)} refundable security deposit.` : ''}${p.minimumRentalDays ? ` Minimum rental ${esc(p.minimumRentalDays)} day${p.minimumRentalDays > 1 ? 's' : ''}.` : ''}</p>` : ''}
        </div>
        <div class="mt-6 flex flex-wrap gap-3">
          <a href="#quote" class="btn btn-primary">${stale ? 'Request a quote' : 'Get your price'} ${arrow}</a>
          ${waitlist ? `<button type="button" class="btn btn-ghost-light" data-rent-open="waitlist">Join the waitlist</button>` : ''}
        </div>
      </div>
    </div>
  </div>
</section>
${staleNote(stale)}
<section class="bg-ivory py-12 lg:py-16"><div class="mx-auto grid max-w-[1440px] gap-10 px-5 lg:grid-cols-[1fr_440px] lg:gap-14 lg:px-10">
  <div class="min-w-0">
    ${p.description ? `<div class="rent-prose">${safeHtml(p.description)}</div>` : ''}
    ${p.specs?.length ? `<div class="rent-block"><h2>Specifications</h2><dl class="rent-spec-table">${p.specs.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}${s.verified === false ? ' <span class="rent-unverified">to be confirmed</span>' : ''}</dd></div>`).join('')}</dl></div>` : ''}
    ${p.applications?.length ? `<div class="rent-block"><h2>Good for</h2><ul class="rent-apps">${p.applications.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}
    ${p.accessories?.length ? `<div class="rent-block"><h2>Add-ons</h2><ul class="rent-addons">${p.accessories.map((a) => `<li><span>${esc(a.name)}${draftTag(a)}</span><span>${a.selectable === false ? esc(a.note || 'Coming soon') : stale ? '' : `${money(a.amount, a.amount % 1 !== 0)} ${esc(perText(a.per))}`}</span></li>`).join('')}</ul></div>` : ''}
    ${transportInfo(p)}
    ${dw?.required ? `<div class="rent-block"><h2>Damage waiver or your own insurance${draftTag(dw)}</h2>
      <p class="text-[15px] text-graphite/80">Every rental needs one: our damage waiver, added to your quote, or a certificate of insurance that our office approves before your booking is final.</p>
      ${!stale && dw.levels?.length ? `<ul class="rent-levels">${dw.levels.map((l) => `<li><strong>${esc(l.name)}</strong><span>${esc(l.percent)}% of rental and add-ons. You pay the first ${money(l.customerShare)} of a covered loss.</span></li>`).join('')}</ul>` : ''}
      ${dw.coverageText ? `<details class="rent-more"><summary>What's covered</summary>${safeHtml(dw.coverageText)}</details>` : ''}
      ${dw.exclusionsText ? `<details class="rent-more"><summary>What's not covered</summary>${safeHtml(dw.exclusionsText)}</details>` : ''}
      ${dw.coiRequirementsText ? `<details class="rent-more"><summary>Using your own insurance</summary>${safeHtml(dw.coiRequirementsText)}</details>` : ''}
    </div>` : ''}
    ${p.runHours || p.fuelPolicy?.applies ? `<div class="rent-block"><h2>Fuel and machine hours${draftTag(p.fuelPolicy)}</h2>
      ${p.fuelPolicy?.applies ? `<p class="text-[15px] text-graphite/80">${esc(p.fuelPolicy.text)}</p>` : ''}
      ${p.runHours ? `<p class="mt-2 text-[15px] text-graphite/80">Included on the hour meter: ${esc(p.runHours.includedPerDay)} hours a day or weekend, ${esc(p.runHours.includedPerWeek)} a week, ${esc(p.runHours.includedPer4Weeks)} per 4 weeks. ${esc(p.runHours.note || '')}</p>` : ''}
    </div>` : ''}
    ${p.requirementsText ? `<div class="rent-block"><h2>What you need</h2><div class="rent-prose">${safeHtml(p.requirementsText)}</div></div>` : ''}
    ${p.cancellationPolicy?.text ? `<div class="rent-block"><h2>Cancellation policy${draftTag(p.cancellationPolicy)}</h2><div class="rent-prose">${safeHtml(p.cancellationPolicy.text)}</div></div>` : ''}
    ${p.faqs?.length ? `<div class="rent-block"><h2>Questions</h2>${p.faqs.map((f) => `<details class="rent-faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>` : ''}
  </div>
  <aside class="min-w-0"><div class="rent-panel" id="quote" data-rent-panel>
    <script type="application/json" id="rent-data">${data}</script>
    ${stale ? `<h2 class="font-display text-[22px] font-bold">Request a quote</h2><p class="mt-2 text-[15px] text-graphite/75">Live pricing is temporarily unavailable. Send us your dates and we'll reply with a price, or call ${PHONE}.</p><button type="button" class="btn btn-primary mt-5 w-full justify-center" data-rent-open="quote">Request a quote</button>` : quotePanel(p)}
  </div></aside>
</div></section>
${related.length ? `<section class="bg-white py-12 lg:py-16"><div class="mx-auto max-w-[1440px] px-5 lg:px-10"><h2 class="font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-bold">Often rented with</h2><div class="rent-grid mt-6">${related.map((r) => cardHtml(r, { stale })).join('')}</div></div></section>` : ''}
${requestDialog(p, stale)}${!stale && bookable(p) ? bookingDialog(p) : ''}`
}

const bookable = (p) => (p.bookingMode === 'reserve' || p.bookingMode === 'approval') && p._booking?.open !== false
/** Booking closed in the CRM: its message with Call and Text in place of Reserve. */
const bookingClosed = (p) => p._booking?.open === false ? `<div class="rent-closed" data-rent-closed><p>${esc(p._booking.message || 'Online booking opens soon. Call or text us to reserve.')}</p><div class="mt-3 grid grid-cols-2 gap-2"><a href="tel:+16136391744" class="btn btn-dark justify-center">Call</a><a href="sms:+16136391744" class="btn btn-outline justify-center">Text</a></div></div>` : ''

function quotePanel(p) {
  const unitBased = p.pricingModel === 'per_unit_packages'
  const timesNeeded = (p.packages || []).some((k) => k.window || (k.hours && k.hours < 24))
  const t = p.transport || {}
  const accessories = (p.accessories || [])
  const services = (p.services || [])
  const dw = p.damageWaiver?.required ? p.damageWaiver : null
  return `<h2 class="font-display text-[22px] font-bold">Get your price</h2>
  <p class="mt-1 text-[14px] text-graphite/65">Instant pricing from our booking system. No contact details needed.</p>
  <form class="rent-form mt-5" data-rent-quote novalidate>
    <fieldset><legend>Dates</legend>
      <div class="rent-cal" data-rent-cal aria-live="polite"></div>
      <div class="grid grid-cols-2 gap-3">
        <label class="rent-field"><span>Start</span><input type="date" name="start" required></label>
        <label class="rent-field"><span>End</span><input type="date" name="end" required></label>
      </div>
      ${timesNeeded ? `<div class="mt-3 grid grid-cols-2 gap-3">
        <label class="rent-field"><span>Pickup or delivery time</span><select name="startTime"><option value="">Full day</option>${['07:00', '08:00', '09:00', '10:00', '12:00', '14:00', '15:00', '16:00', '17:00'].map((h) => `<option value="${h}">${h}</option>`).join('')}</select></label>
        <label class="rent-field"><span>Return time</span><select name="endTime"><option value="">Full day</option>${['07:00', '07:30', '08:00', '10:00', '12:00', '14:00', '16:00', '17:00'].map((h) => `<option value="${h}">${h}</option>`).join('')}</select></label>
      </div>${(p.packages || []).some((k) => k.window) ? `<p class="rent-hint">Weekend rate: start Friday after 3 PM, return Monday before 8 AM.</p>` : ''}` : ''}
    </fieldset>
    ${unitBased ? `<fieldset><legend>How much fence?</legend>
      <label class="rent-field"><span>Linear feet</span><input type="number" name="linearFeet" min="1" max="20000" step="1" inputmode="numeric" placeholder="e.g. 235"></label>
      <p class="rent-hint" data-rent-units></p>
      ${p.longTermOffer ? `<label class="rent-check"><input type="checkbox" name="longTerm"> <span>${esc(p.longTermOffer.label)} (${money(p.longTermOffer.amount, true)} ${esc(perText(p.longTermOffer.per))})</span></label>` : ''}
    </fieldset>` : ''}
    <fieldset><legend>Delivery and pickup</legend>
      <div class="rent-seg" role="radiogroup" aria-label="Getting it there">
        <label><input type="radio" name="delivery" value="odp" checked><span>We deliver</span></label>
        <label${t.customerPickupAllowed ? '' : ' hidden'}><input type="radio" name="delivery" value="customer"><span>I'll pick it up</span></label>
      </div>
      <div class="rent-seg mt-2" role="radiogroup" aria-label="Getting it back">
        <label><input type="radio" name="pickup" value="odp" checked><span>We collect it</span></label>
        <label${t.customerReturnAllowed ? '' : ' hidden'}><input type="radio" name="pickup" value="customer"><span>I'll return it</span></label>
      </div>
      <div class="mt-3 grid gap-3" data-rent-address>
        <label class="rent-field"><span>Delivery address</span><input type="text" name="street" autocomplete="street-address" placeholder="Street address"></label>
        <div class="grid grid-cols-2 gap-3"><label class="rent-field"><span>City</span><input type="text" name="city" autocomplete="address-level2" value="Ottawa"></label><label class="rent-field"><span>Postal code</span><input type="text" name="postalCode" autocomplete="postal-code" maxlength="7" placeholder="K2S 1A1"></label></div>
      </div>
    </fieldset>
    ${services.length || accessories.length ? `<fieldset><legend>Add-ons and services</legend>
      ${services.map((s) => `<label class="rent-check"><input type="checkbox" name="service" value="${esc(s.code)}"${s.defaultSelected ? ' checked' : ''}> <span>${esc(s.name)}</span><em>${s.model === 'per_unit_min' ? `${money(s.perUnit, true)} per ${esc(p.unitLabel || 'unit')}, ${money(s.minimum)} min` : s.model === 'flat' ? money(s.amount) : 'Quoted'}</em></label>`).join('')}
      ${accessories.map((a) => a.selectable === false ? `<div class="rent-check rent-check-off"><span>${esc(a.name)}</span><em>${esc(a.note || 'Coming soon')}</em></div>` : `<div class="rent-check"><label class="flex flex-1 items-center gap-2"><input type="checkbox" name="accessory" value="${esc(a.code)}"> <span>${esc(a.name)}</span></label>${/^each/.test(a.per || '') ? `<input type="number" class="rent-qty" name="qty-${esc(a.code)}" min="1" max="50" value="1" aria-label="How many ${esc(a.name)}">` : ''}<em>${money(a.amount, a.amount % 1 !== 0)} ${esc(perText(a.per))}</em></div>`).join('')}
    </fieldset>` : ''}
    ${dw ? `<fieldset><legend>Damage protection</legend>
      ${dw.levels.map((l) => `<label class="rent-check"><input type="radio" name="protection" value="waiver:${esc(l.code)}"${l.default ? ' checked' : ''}> <span>${esc(l.name)}</span><em>${esc(l.percent)}%, you pay first ${money(l.customerShare)}</em></label>`).join('')}
      ${dw.ownInsuranceAllowed ? `<label class="rent-check"><input type="radio" name="protection" value="own_insurance"> <span>My own insurance</span><em>Certificate required</em></label>` : ''}
    </fieldset>` : ''}
  </form>
  <div class="rent-result" data-rent-result aria-live="polite"><p class="rent-hint">Choose your dates to see the price.</p></div>
  <div class="mt-5 grid gap-2" data-rent-actions>
    ${bookable(p) ? `<button type="button" class="btn btn-primary w-full justify-center" data-rent-reserve disabled>${p.bookingMode === 'approval' ? 'Request to book' : 'Reserve these dates'}</button>
    <p class="rent-hint text-center" data-rent-reserve-hint>${p.bookingMode === 'approval' ? 'We hold your dates while our office reviews your booking.' : 'We hold your dates for 15 minutes while you finish booking.'}</p>
    <button type="button" class="btn btn-outline w-full justify-center" data-rent-open="quote" disabled>Request a quote instead</button>` : `<button type="button" class="btn btn-primary w-full justify-center" data-rent-open="quote" disabled>Request this quote</button>`}
    <button type="button" class="btn btn-outline w-full justify-center" data-rent-open="waitlist">Join the waitlist</button>
    ${bookingClosed(p)}
    ${p._booking?.open !== false && p.bookingMode !== 'request' && !bookable(p) ? '<p class="rent-hint text-center">Online booking with a deposit opens soon. Send this quote and our team will confirm your dates.</p>' : ''}
  </div>`
}

/** Phase 2 booking (bookingMode reserve or approval): details, agreement and signature, then the CRM's Stripe Checkout.
 *  Every amount in it comes from a CRM quote; the browser only collects choices. */
function bookingDialog(p) {
  const t = p.transport || {}
  const dw = p.damageWaiver?.required ? p.damageWaiver : null
  const optional = (p.services || []).filter((s) => s.optional)
  const approval = p.bookingMode === 'approval'
  return `<dialog class="rent-dialog bk-dialog" data-bk aria-labelledby="bk-title">
  <div class="bk-head">
    <div><h2 id="bk-title" class="font-display text-[22px] font-bold">Book the ${esc(p.name)}</h2><p class="text-[14px] text-graphite/65" data-bk-dates></p></div>
    <button type="button" class="bk-x" data-bk-cancel aria-label="Cancel booking and release my dates">&times;</button>
  </div>
  <p class="bk-timer" data-bk-timer role="timer" aria-live="off"></p>
  <ol class="bk-steps" aria-label="Booking steps"><li data-bk-dot="details" aria-current="step">Details</li><li data-bk-dot="agreement">Agreement</li><li data-bk-dot="pay">${approval ? 'Review' : 'Deposit'}</li></ol>
  <div class="bk-test" data-bk-test hidden><strong>Draft agreement, not binding.</strong> Test booking, no real charge.</div>

  <form class="rent-form" data-bk-details novalidate>
    <fieldset><legend>Delivery and pickup</legend>
      <div class="rent-seg" role="radiogroup" aria-label="Getting it there">
        <label><input type="radio" name="bk_delivery" value="odp" checked><span>We deliver</span></label>
        <label${t.customerPickupAllowed ? '' : ' hidden'}><input type="radio" name="bk_delivery" value="customer"><span>I'll pick it up</span></label>
      </div>
      <div class="rent-seg mt-2" role="radiogroup" aria-label="Getting it back">
        <label><input type="radio" name="bk_pickup" value="odp" checked><span>We collect it</span></label>
        <label${t.customerReturnAllowed ? '' : ' hidden'}><input type="radio" name="bk_pickup" value="customer"><span>I'll return it</span></label>
      </div>
      <div class="mt-3 grid gap-3" data-bk-address>
        <label class="rent-field"><span>Delivery address</span><input type="text" name="street" autocomplete="street-address" placeholder="Street address"></label>
        <div class="grid grid-cols-2 gap-3"><label class="rent-field"><span>City</span><input type="text" name="city" autocomplete="address-level2"></label><label class="rent-field"><span>Postal code</span><input type="text" name="postalCode" autocomplete="postal-code" maxlength="7" placeholder="K2S 1A1"></label></div>
      </div>
      <div class="mt-3 grid gap-3">
        <label class="rent-field"><span data-bk-window-label>Delivery window</span><select name="preferredWindow"><option value="morning">Morning (7 AM to noon)</option><option value="afternoon">Afternoon (noon to 5 PM)</option><option value="anytime">Any time that day</option></select></label>
        <label class="rent-field"><span>Site instructions (optional)</span><textarea name="instructions" rows="2" maxlength="1000" placeholder="Gate code, where to drop it, parking"></textarea></label>
      </div>
    </fieldset>
    <fieldset data-bk-reqs hidden><legend>A few questions</legend><div class="grid gap-3" data-bk-reqs-list></div></fieldset>
    ${dw ? `<fieldset><legend>Damage protection</legend>
      ${dw.levels.map((l) => `<label class="rent-check"><input type="radio" name="bk_protection" value="waiver:${esc(l.code)}"> <span>${esc(l.name)}</span><em>${esc(l.percent)}%, you pay first ${money(l.customerShare)}</em></label>`).join('')}
      ${dw.ownInsuranceAllowed ? `<label class="rent-check"><input type="radio" name="bk_protection" value="own_insurance"> <span>My own insurance</span><em>Certificate required</em></label>
      <div class="bk-coi" data-bk-coi hidden>
        <label class="rent-field"><span>Certificate of insurance (PDF, JPG or PNG, up to 10 MB)</span><input type="file" name="coi" accept="application/pdf,image/jpeg,image/png"></label>
        <p class="rent-hint" data-bk-coi-status>Our office checks your certificate before the booking is final.</p>
        ${dw.coiRequirementsText ? `<div class="rent-prose text-[14px]">${safeHtml(dw.coiRequirementsText)}</div>` : ''}
      </div>` : ''}
    </fieldset>` : ''}
    ${optional.length ? `<fieldset><legend>Optional</legend>${optional.map((s) => `<label class="rent-check"><input type="checkbox" name="bk_service" value="${esc(s.code)}"> <span>${esc(s.name)}</span><em>${s.model === 'flat' ? money(s.amount) : 'Quoted'}</em></label>`).join('')}</fieldset>` : ''}
    <div class="rent-result" data-bk-quote aria-live="polite"></div>
    <p class="rent-err" data-bk-err role="alert"></p>
    <button type="submit" class="btn btn-primary mt-2 w-full justify-center" data-bk-next>Continue to the agreement</button>
  </form>

  <form class="rent-form" data-bk-sign novalidate hidden>
    <div class="bk-agreement" data-bk-agreement tabindex="0" aria-label="Rental agreement"><p class="rent-hint">Loading the agreement...</p></div>
    <div class="rent-result mt-4" data-bk-money></div>
    <div class="bk-terms" data-bk-terms></div>
    <fieldset><legend>Your details</legend>
      <div class="grid gap-3">
        <label class="rent-field"><span>Full name</span><input type="text" name="name" autocomplete="name" required></label>
        <label class="rent-field"><span>Company (optional)</span><input type="text" name="company" autocomplete="organization"></label>
        <div class="grid gap-3 sm:grid-cols-2"><label class="rent-field"><span>Email</span><input type="email" name="email" autocomplete="email" required></label><label class="rent-field"><span>Phone</span><input type="tel" name="phone" autocomplete="tel" required></label></div>
        <label class="rent-check" data-bk-same-wrap><input type="checkbox" name="billingSame" checked> <span>Billing address is the delivery address</span></label>
        <div class="grid gap-3" data-bk-billing hidden>
          <label class="rent-field"><span>Billing address</span><input type="text" name="billStreet" autocomplete="billing street-address"></label>
          <div class="grid grid-cols-2 gap-3"><label class="rent-field"><span>City</span><input type="text" name="billCity" autocomplete="billing address-level2"></label><label class="rent-field"><span>Postal code</span><input type="text" name="billPostal" autocomplete="billing postal-code" maxlength="7"></label></div>
        </div>
      </div>
    </fieldset>
    <fieldset><legend>Signature</legend>
      <div class="rent-seg" role="radiogroup" aria-label="How to sign">
        <label><input type="radio" name="sigType" value="drawn" checked><span>Draw</span></label>
        <label><input type="radio" name="sigType" value="typed"><span>Type</span></label>
      </div>
      <div class="bk-sig mt-3" data-bk-draw><canvas width="600" height="180" data-bk-canvas aria-label="Draw your signature"></canvas><button type="button" class="bk-clear" data-bk-clear>Clear</button></div>
      <label class="rent-field mt-3" data-bk-typed hidden><span>Type your full name as your signature</span><input type="text" name="typedSignature" autocomplete="off" class="bk-typed"></label>
    </fieldset>
    <div class="grid gap-2">
      <label class="rent-check"><input type="checkbox" name="agree"> <span data-bk-consent>I have read and agree to the rental agreement, the damage waiver terms and the cancellation policy.</span></label>
      <label class="rent-check"><input type="checkbox" name="saveCard"> <span data-bk-paytext>Save my card for the refundable security deposit and any charges after return described in the agreement. Required to book online.</span></label>
      <label class="rent-check"><input type="checkbox" name="marketingConsent"> <span>Send me rental offers and news from Ottawa Deck Pro. I can unsubscribe anytime.</span></label>
    </div>
    <p class="rent-err" data-bk-err2 role="alert"></p>
    <div class="mt-3 grid gap-2">
      <button type="submit" class="btn btn-primary w-full justify-center" data-bk-submit>${approval ? 'Sign and send for approval' : 'Sign and pay the deposit'}</button>
      <button type="button" class="btn btn-outline w-full justify-center" data-bk-back>Back to details</button>
    </div>
    <p class="mt-3 text-[12px] text-graphite/55">${approval ? 'No payment now. We email a secure payment link once our office approves your booking.' : 'You pay the reservation deposit on Stripe\'s secure checkout. We never see your card number.'} See our <a href="/privacy-policy" class="underline">privacy policy</a>.</p>
  </form>

  <div class="rent-thanks" data-bk-done hidden></div>
</dialog>`
}

function requestDialog(p, stale) {
  return `<dialog class="rent-dialog" data-rent-dialog aria-labelledby="rent-dialog-title">
  <form method="dialog" class="rent-dialog-x"><button aria-label="Close">&times;</button></form>
  <form class="rent-form" data-rent-request novalidate>
    <h2 id="rent-dialog-title" class="font-display text-[22px] font-bold" data-rent-title>Request this quote</h2>
    <p class="mt-1 text-[14px] text-graphite/65" data-rent-sub>${esc(p.name)}</p>
    <div class="rent-summary" data-rent-summary></div>
    <div class="mt-4 grid gap-3">
      <label class="rent-field"><span>Full name</span><input type="text" name="name" autocomplete="name" required></label>
      <label class="rent-field"><span>Company (optional)</span><input type="text" name="company" autocomplete="organization"></label>
      <div class="grid gap-3 sm:grid-cols-2"><label class="rent-field"><span>Email</span><input type="email" name="email" autocomplete="email"></label><label class="rent-field"><span>Phone</span><input type="tel" name="phone" autocomplete="tel"></label></div>
      <p class="rent-hint -mt-1">Email or phone, so we can reach you.</p>
      <label class="rent-field"><span>Project type</span><select name="projectType"><option value="">Choose one</option><option value="residential_renovation">Home renovation or landscaping</option><option value="new_construction">New construction</option><option value="commercial">Commercial or multi-unit</option><option value="event">Event</option><option value="other">Other</option></select></label>
      <label class="rent-field" data-rent-dates-only hidden><span>Dates you need it</span><input type="text" name="datesText" placeholder="e.g. May 3 to May 30"></label>
      <label class="rent-field"><span>Notes (optional)</span><textarea name="notes" rows="3" maxlength="2000" placeholder="Site access, timing, anything we should know"></textarea></label>
      <label class="hidden" aria-hidden="true">Company website<input type="text" name="company_website" tabindex="-1" autocomplete="off"></label>
      <label class="rent-check"><input type="checkbox" name="marketingConsent"> <span>Send me rental offers and news from Ottawa Deck Pro. I can unsubscribe anytime.</span></label>
    </div>
    <p class="rent-err" data-rent-err role="alert"></p>
    <button type="submit" class="btn btn-primary mt-4 w-full justify-center" data-rent-submit>Send request</button>
    <p class="mt-3 text-[12px] text-graphite/55">We use your details to reply to this request. See our <a href="/privacy-policy" class="underline">privacy policy</a>.</p>
  </form>
  <div class="rent-thanks" data-rent-thanks hidden></div>
</dialog>`
}

/** Head tags: title, meta, canonical, robots, Open Graph and structured data from the CRM's SEO fields. */
export function productLd(p, canonical, stale) {
  const prices = (p.displayPrices || []).map((x) => x.amount).filter((x) => x > 0)
  const product = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: plain(p.description).slice(0, 500) || p.seo?.description, image: (p.gallery || [p.cardImage]).filter(Boolean).map((g) => abs(g.url)), url: canonical, category: 'Equipment rental' }
  if (!stale && prices.length && !p.priceOnRequest) product.offers = { '@type': 'AggregateOffer', priceCurrency: 'CAD', lowPrice: Math.min(...prices).toFixed(2), highPrice: Math.max(...prices).toFixed(2), offerCount: prices.length, availability: p.status === 'available' || p.status === 'limited' ? 'https://schema.org/InStock' : p.status === 'coming_soon' ? 'https://schema.org/PreOrder' : 'https://schema.org/OutOfStock', seller: { '@type': 'Organization', name: 'Ottawa Deck Pro' } }
  return product
}
export const abs = (u) => (/^https?:/.test(u || '') ? u : ORIGIN + (u || ''))
export function breadcrumbLd(items) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(url) })) }
}

/** Stripe sends visitors back here. The page polls the CRM; it shows Confirmed only when the CRM says confirmed. */
export function bookingReturnPage(kind) {
  const hero = (h, sub) => `<section class="bg-charcoal pb-14 pt-36 text-ivory"><div class="mx-auto max-w-[900px] px-5 lg:px-10">${crumbs([['Home', '/'], ['Rentals', '/rentals'], ['Booking', null]])}<h1 class="mt-4 font-display text-[clamp(2rem,4vw,3rem)] font-extrabold" data-bk-h1>${h}</h1><p class="mt-3 max-w-xl text-ivory/75" data-bk-sub>${sub}</p></div></section>`
  if (kind === 'cancelled') return `${hero('Payment not completed', 'Your dates were released. Nothing was charged.')}
  <section class="bg-ivory py-14"><div class="mx-auto max-w-[900px] px-5 lg:px-10" data-bk-return="cancelled">
    <p class="text-[16px] text-graphite/80">You can pick dates again whenever you're ready, or call <a class="underline" href="tel:6136391744">${PHONE}</a> and we'll help you book.</p>
    <a href="/rentals" class="btn btn-primary mt-6" data-bk-back-link>Back to rentals</a>
  </div></section>`
  return `${hero('Checking your payment', 'This usually takes a few seconds.')}
  <section class="bg-ivory py-14"><div class="mx-auto max-w-[900px] px-5 lg:px-10" data-bk-return="confirmed">
    <div class="bk-test" data-bk-test hidden>Test booking, no real charge.</div>
    <div class="rent-panel" data-bk-status aria-live="polite"><p class="rent-hint">Checking with our booking system...</p></div>
  </div></section>`
}
