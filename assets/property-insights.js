/* Property Insights page (/property-insights). Loaded only on that page, after site.js.
   - Address lookup: /api/property/token then /api/property/lookup (one address, exact match, server side). The lookup returns a
     teaser only (how many records, which kinds). First name + email unlock the full report (/api/property/unlock), which also
     emails it. Private report links (?r=, 30 days) open the full report via /api/property/view.
   - Deck condition check: transparent rules, shown on the page (see "How the recommendation is worked out").
   - Calculator: the site's own calculator (site.js) is used as is; this file only reads its result.
   - Report: /api/property/report. Marketing consent is a separate, unticked box.
   - Estimate: the site's existing estimate form. Results are copied in only when the visitor clicks "Add my results".
   Analytics: Property Insights events below are engagement events only, never lead conversions. They stay OFF until
   window.ODP_PI_ANALYTICS === true is set on purpose (production, after Sump approves). They never include an address,
   name, email, phone or permit text. Add ?pi_debug=1 to see them in the console. */
;(function () {
  'use strict'
  var d = document, CFG = window.ODP_PI || {}
  var $ = function (s, r) { return (r || d).querySelector(s) }
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)) }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  var DEBUG = /[?&]pi_debug=1\b/.test(location.search)
  var fired = {}
  function track(name, params, once) {
    if (once && fired[name]) return
    fired[name] = 1
    var p = params || {}
    if (DEBUG) console.info('[property insights event]', name, p)
    if (window.ODP_PI_ANALYTICS === true && !CFG.preview && typeof window.gtag === 'function') window.gtag('event', name, p)
  }
  var state = { query: null, result: null, assessment: null }
  window.PI_STATE = state // read by the planning toolkit (property-insights-plan.js)
  var PLAN = function () { return window.PIPlan }
  var bump = function () { try { d.dispatchEvent(new Event('pi:update')) } catch (e) {} }
  var demo = null; try { var dj = $('#pi-demo'); if (dj) demo = JSON.parse(dj.textContent) } catch (e) {}
  var params = new URLSearchParams(location.search)
  // page the visitor started from (Property Insights box on an SEO page): kept for this visit, sent with the report request
  var PI_SRC = ''
  try {
    var ps = (params.get('pi_src') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80)
    if (ps) { sessionStorage.setItem('pi_src', ps); params.delete('pi_src'); history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash) }
    PI_SRC = ps || sessionStorage.getItem('pi_src') || ''
  } catch (e) {}
  // anonymous referral: ?ref= is a random id made by the sharer's browser (never personal data)
  var REF = ''
  try { REF = (params.get('ref') || sessionStorage.getItem('pi_ref') || '').replace(/[^a-z0-9]/gi, '').slice(0, 12); if (REF) sessionStorage.setItem('pi_ref', REF) } catch (e) {}
  var myRef = ''; try { myRef = localStorage.getItem('pi_my_ref') || ''; if (!myRef) { myRef = Math.random().toString(36).slice(2, 10); localStorage.setItem('pi_my_ref', myRef) } } catch (e) { myRef = Math.random().toString(36).slice(2, 10) }
  track('property_insights_view', { has_utm: /[?&]utm_/.test(location.search) ? 'yes' : 'no', referred: REF ? 'yes' : 'no' }, true)
  if (params.get('ref')) track('property_referral_visit', {}, true)

  // ---------- token (fetched early: lookups need a token at least ~1 second old) ----------
  var tok = null, tokAt = 0
  function getToken() {
    if (demo) return Promise.resolve('demo')
    if (tok && Date.now() - tokAt < 25 * 60 * 1000) return Promise.resolve(tok)
    return fetch('/api/property/token', { credentials: 'same-origin' }).then(function (r) { return r.json() }).then(function (j) { tok = j.t; tokAt = Date.now(); return tok })
  }
  getToken().catch(function () {})
  function aged(ms) { var wait = Math.max(0, tokAt + ms - Date.now()); return new Promise(function (r) { setTimeout(r, wait) }) }
  function post(path, body) {
    return getToken().then(function (t) { return aged(1400).then(function () { return t }) }).then(function (t) {
      body.t = t
      return fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    }).then(function (r) { return r.json().then(function (j) { if (j && j.code === 'token') { tok = null } return { status: r.status, body: j } }) })
  }

  // ---------- demo lookups (preview builds only: invented addresses, no server) ----------
  function demoLookup(street, unit) {
    var k = (unit ? unit + '-' : '') + String(street).toLowerCase().replace(/,.*$/, '').replace(/\b(avenue|ave)\b/, 'ave').replace(/\b(drive|dr)\b/, 'dr').replace(/\b(road|rd)\b/, 'rd').replace(/\b(street|st)\b/, 'st').replace(/[^a-z0-9]/g, '')
    var hit = demo[k]
    if (!hit) return Promise.resolve({ status: 200, body: hit === undefined ? { ok: true, match: 'none', coverage: demo._coverage } : hit })
    if (!hit.events) return Promise.resolve({ status: 200, body: hit })
    var kinds = {}; hit.events.forEach(function (e) { var g = e.category === 'deck' ? 'Deck permits' : e.group === 'pool' ? 'Pools and hot tubs' : e.group === 'outdoor' ? 'Outdoor structures' : e.category === 'addition' ? 'Additions and new living space' : e.category === 'new_home' ? 'Home construction' : 'Renovations and repairs'; kinds[g] = (kinds[g] || 0) + 1 })
    demoFull = hit
    return Promise.resolve({ status: 200, body: { ok: true, teaser: true, match: hit.match, address: hit.address, count: hit.events.length, region: hit.region, deckRecord: !!kinds['Deck permits'], categories: Object.keys(kinds).map(function (l) { return { label: l, count: kinds[l] } }), unlock: 'demo' } })
  }
  var demoFull = null

  // ---------- search ----------
  var form = $('[data-pi-search]'), statusEl = $('[data-pi-status]')
  var resultsSec = $('#pi-results'), resultsBox = $('[data-pi-results]')
  /* report limit reached (server code 'cap'): the message plus a button that copies the public tool link */
  function showCap(el, msg) {
    if (!el) return
    el.innerHTML = '<span class="pi-cap"><span>' + esc(msg) + '</span> <button type="button" class="pi-cap-copy" data-pi-cap-copy>Copy link</button></span>'
    var b = el.querySelector('[data-pi-cap-copy]'), url = 'https://www.ottawadeckpro.ca/property-insights'
    b && b.addEventListener('click', function () {
      var done = function () { b.textContent = 'Link copied' }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { window.prompt('Copy this link:', url) })
      else window.prompt('Copy this link:', url)
    })
  }
  function setStatus(msg, bad) { if (!statusEl) return; statusEl.textContent = msg; statusEl.classList.toggle('bad', !!bad) }
  $$('[data-pi-try]').forEach(function (b) { b.addEventListener('click', function () { form.street.value = b.getAttribute('data-pi-try'); form.confirm.checked = true; form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true })) }) })
  form && form.addEventListener('submit', function (e) {
    e.preventDefault()
    var street = form.street.value.trim(), unit = form.unit.value.trim(), postal = form.postal.value.trim()
    if (!/\d/.test(street) || street.replace(/[^a-z]/gi, '').length < 3) { setStatus('Enter your street address with the house number, for example 123 Maple Crescent.', true); form.street.focus(); return }
    if (!form.confirm.checked) { setStatus('Please confirm you own, live at, or are authorized to research this property.', true); form.confirm.focus(); return }
    if (form.website.value) return
    var btn = form.querySelector('button[type=submit]'); btn.disabled = true; btn.classList.add('busy')
    setStatus('Looking up your property…')
    track('property_lookup_started')
    var q = { street: street, unit: unit, postal: postal }
    ;(demo ? demoLookup(street, unit) : post('/api/property/lookup', { street: street, unit: unit, postal: postal, confirm: true, hp: '' })).then(function (res) {
      btn.disabled = false; btn.classList.remove('busy')
      var b = res.body || {}
      if (!b.ok) { setStatus(b.error || 'Something went wrong. Please try again or call ' + CFG.phone + '.', true); return }
      if (b.match === 'needs_unit') { setStatus('This address has several units. Add your unit number under “Add a unit number or postal code” and search again.', true); var m = $('.pi-more', form); if (m) m.open = true; form.unit.focus(); return }
      if (b.match === 'ambiguous') { setStatus(b.needsCity ? 'That street name exists in more than one area. Add the area after a comma, for example “12 Rue Principale, Aylmer”, and search again.' : 'More than one street matches. Add the street type (Street, Avenue, Crescent…) or your postal code and search again.', true); var m2 = $('.pi-more', form); if (m2) m2.open = true; return }
      state.query = q
      if (b.match === 'none' || b.match === 'outside') { state.result = null; setStatus(''); renderNone(b, q); track('property_lookup_no_match', { outside: b.match === 'outside' ? 'yes' : 'no' }); return }
      setStatus('')
      state.teaser = b
      renderTeaser(b)
      track('property_lookup_completed', { match_type: b.match, permit_count: b.count > 5 ? '6+' : String(b.count), deck_permit: b.deckRecord ? 'yes' : 'no', region: b.region })
    }).catch(function () { btn.disabled = false; btn.classList.remove('busy'); setStatus('We could not reach the records just now. Please try again or call ' + CFG.phone + '.', true) })
  })

  // ---------- rendering ----------
  var GROUP_ICON = {
    outdoor: '<path d="M3 15h18M5 15v5M19 15v5M12 15v5M4 11h16l-2-4H6z"/>',
    pool: '<path d="M3 14c2 0 2 1.5 4.5 1.5S10 14 12 14s2 1.5 4.5 1.5S19 14 21 14M3 18c2 0 2 1.5 4.5 1.5S10 18 12 18s2 1.5 4.5 1.5S19 18 21 18M8 12V5a2 2 0 0 1 4 0M16 12V5a2 2 0 0 0-4 0"/>',
    home: '<path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6"/>',
  }
  var ico = function (g) { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (GROUP_ICON[g] || GROUP_ICON.home) + '</svg>' }
  var PHOTO = CFG.photos || {}
  function photoTag(id) { var p = PHOTO[id] || PHOTO.lighting; return p ? '<img src="' + esc(p.src) + '" alt="' + esc(p.alt) + '" loading="lazy" decoding="async">' : '' }
  var BAND_TEXT = {
    recent: 'A newer deck usually needs routine care: cleaning, keeping debris off the boards and a yearly look at railings and stairs. It is also a good time for upgrades like lighting or privacy screens.',
    established: 'At this point, wood decks usually need regular refinishing, and fasteners, railings and stair treads are worth a closer look each spring.',
    mature: 'Decks of this age often show wear in boards, railings and stairs. A condition check tells you whether maintenance, resurfacing or a replacement makes the most sense.',
    older: 'If this is the original deck, it is worth a professional look at the framing, footings and ledger connection, along with the boards and railings. Many homeowners at this stage weigh resurfacing against a full replacement.',
  }
  function coverageNote(c) {
    if (!c) return ''
    if (c.note) return c.note
    return [c.ON && c.ON.note, c.QC && c.QC.note].filter(Boolean).join(' ')
  }
  // "Book my free estimate" panel: stands out, with the deck calculator and the PDF right beside it
  function bookPanel(pdfLabel) {
    return '<div class="pi-none-cta pi-book-cta reveal in"><div><p class="pi-none-cta-k">Free · No obligation</p><h3>Book your free estimate</h3><p>' + (state.contact && state.contact.first ? 'Your details are already filled in. Just add your phone number.' : 'Tell us what you have in mind. We reply within 24 hours.') + ' Measurements, a detailed estimate, a 2D layout and 3D renderings, all complimentary.</p></div>' +
      '<div class="pi-none-cta-b"><button type="button" class="btn btn-primary" data-pi-book>Book my free estimate</button><a href="#pi-cost" class="btn btn-light">Use the deck cost calculator</a><button type="button" class="btn btn-ghost-light" data-pi-pdf>' + (pdfLabel || 'Download my report (PDF)') + '</button></div></div>'
  }
  function ctas(primary) {
    return '<div class="pi-ctas">' +
      '<a href="#estimate" class="btn btn-primary" data-pi-est>Get Your Free Estimate</a>' +
      (primary === 'replace' ? '<a href="' + esc(CFG.links.decks) + '" class="btn btn-outline">Explore Deck Replacement Options</a>' : '<a href="#pi-cost" class="btn btn-outline">Start Planning Your New Deck</a>') +
      '<a href="#assess" class="btn btn-outline">Request a Professional Deck Assessment</a></div>'
  }
  // ---------- teaser and email unlock ----------
  function renderTeaser(b) {
    var cats = b.categories.map(function (c) { return '<li><b>' + c.count + '</b><span>' + esc(c.label) + '</span></li>' }).join('')
    var html = '<div class="pi-teaser reveal in">' +
      '<div class="pi-teaser-top"><p class="eyebrow text-bronze-dark">Records found</p><h2 class="pi-addr">We found <span class="pi-hl">' + b.count + ' recorded permit' + (b.count === 1 ? '' : 's') + '</span> for ' + esc(titleCase(b.address)) + '.</h2>' +
      (b.match === 'close' ? '<p class="pi-note">We matched your search to <b>' + esc(titleCase(b.address)) + '</b>. Not your street? Search again with the street type.</p>' : '') +
      '<ul class="pi-kinds">' + cats + '</ul>' +
      (b.deckRecord ? '<p class="pi-teaser-hook">Your report includes when your deck permit was issued and roughly how old your deck could be.</p>' : '<p class="pi-teaser-hook">Your report includes your recorded improvement timeline, what it means for your backyard and what a deck could cost today.</p>') + '</div>' +
      '<div class="pi-teaser-grid"><div class="pi-locked" aria-hidden="true">' +
      '<div class="pi-lock-card"><span class="pi-lock-num">??</span><span class="pi-lock-l">years since your deck permit</span></div>' +
      '<div class="pi-lock-line"><i></i><i></i></div><div class="pi-lock-line"><i></i><i></i></div><div class="pi-lock-line"><i></i><i></i></div>' +
      '<div class="pi-lock-badge"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Your full report</div></div>' +
      '<form class="pi-unlock ef" data-pi-unlock novalidate><p class="pi-unlock-k">Free · Instant · No obligation</p><h3>Unlock your free personalized report</h3><p class="pi-unlock-sub">Enter your first name and email. Your full results open right here, and we email you a copy to keep.</p>' +
      '<div class="grid gap-3 sm:grid-cols-2"><label class="field ef-field"><span>First name<i aria-hidden="true"> *</i></span><span class="ef-input"><input name="first" type="text" autocomplete="given-name" required maxlength="60" placeholder="First name"></span><em class="err"></em></label>' +
      '<label class="field ef-field"><span>Email<i aria-hidden="true"> *</i></span><span class="ef-input"><input name="email" type="email" autocomplete="email" required maxlength="200" placeholder="you@email.com"></span><em class="err"></em></label></div>' +
      '<label class="field ef-field pi-tf"><span>Project timing</span><span class="ef-input"><select name="timeframe" class="pi-select"><option value="">When might you start? (optional)</option><option>Spring 2027</option><option>Summer 2027</option><option>Fall 2027</option><option>Later</option><option>Just planning</option></select></span></label>' +
      '<label class="pi-consent"><input type="checkbox" name="consent" value="yes"><span>' + esc(CFG.consentText) + '</span></label>' +
      '<input type="text" name="website" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true">' +
      '<button type="submit" class="ef-submit">Unlock my full report <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10m0 0L9 4m4 4l-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<p class="pi-small">By requesting your report, you agree Ottawa Deck Pro may email you about decks and outdoor projects for up to 6 months. Unsubscribe anytime. Sent by Ottawa Deck Pro, 6930 Fallowfield Road, Ottawa, ON, ' + esc(CFG.phone) + '. See our <a href="/privacy-policy" class="underline underline-offset-4">privacy policy</a>.</p>' +
      '<p class="form-status" role="status" aria-live="polite" data-pi-unlock-status></p></form></div></div>'
    resultsBox.innerHTML = html
    showResults()
    var uf = $('[data-pi-unlock]', resultsBox)
    try { var saved = JSON.parse(sessionStorage.getItem('pi_contact') || 'null'); if (saved) { uf.first.value = saved.first || ''; uf.email.value = saved.email || '' } } catch (e) {}
    uf.addEventListener('submit', function (e) { e.preventDefault(); unlock(uf, b) })
    setTimeout(function () { (uf.first.value ? uf.email : uf.first).focus({ preventScroll: true }) }, 500)
  }
  function unlock(uf, b) {
    var st = $('[data-pi-unlock-status]', uf), ok = true
    ;['first', 'email'].forEach(function (n) { var inp = uf[n], f = inp.closest('.field'), v = inp.value.trim(), bad = !v || (n === 'email' && !/^\S+@\S+\.\S+$/.test(v)); f.classList.toggle('invalid', bad); f.querySelector('.err').textContent = bad ? (v ? 'Enter a valid email' : 'Required') : ''; if (bad) ok = false })
    if (!ok || uf.website.value) return
    var btn = uf.querySelector('button[type=submit]'); btn.disabled = true; btn.classList.add('busy'); st.textContent = 'Preparing your report…'
    var consent = uf.consent.checked, first = uf.first.value.trim(), email = uf.email.value.trim()
    try { sessionStorage.setItem('pi_contact', JSON.stringify({ first: first, email: email })) } catch (e) {}
    var req = demo ? Promise.resolve({ status: 200, body: Object.assign({ ok: true, emailed: 'demo', reportLink: '' }, demoFull) }) :
      fetch('/api/property/unlock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ u: b.unlock, first: first, email: email, postal: form && form.postal ? form.postal.value.trim() : '', consent: consent, consent_text: CFG.consentText, timeframe: uf.timeframe.value, attribution: attribution(), region: b.region, hp: '' }) }).then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j } }) })
    req.then(function (res) {
      btn.disabled = false; btn.classList.remove('busy')
      var r = res.body || {}
      if (!r.ok) { if (r.code === 'cap') { showCap(st, r.error); return } st.textContent = r.error || 'Something went wrong. Please try again.'; if (r.code === 'expired') { tok = null } return }
      track('property_report_unlocked', { region: b.region, referred: REF ? 'yes' : 'no' })
      track('property_report_requested', { with_lookup: 'yes', with_assessment: 'no', with_calculator: 'no', referred: REF ? 'yes' : 'no' })
      if (consent) track('property_marketing_opt_in', { referred: REF ? 'yes' : 'no' })
      state.contact = { first: first, email: email }; state.reportLink = r.reportLink || ''; state.estimateToken = r.estimateToken || ''
      if (rForm && rForm.timeframe && uf.timeframe.value) rForm.timeframe.value = uf.timeframe.value
      if (rForm) { rForm.first.value = first; rForm.email.value = email }
      state.result = r; state.unlocked = true
      renderResult(r, { emailed: r.emailed, first: first })
    }).catch(function () { btn.disabled = false; btn.classList.remove('busy'); st.textContent = 'We could not unlock your report just now. Please try again or call ' + CFG.phone + '.' })
  }
  function shareUrl(channel) { return CFG.toolUrl + '?ref=' + myRef + '&utm_source=share&utm_medium=' + channel + '&utm_campaign=property_insights_referral' }
  var SHARE_TEXT = 'How old is your deck? This free Ottawa Deck Pro tool shows your property’s recorded improvement history and what your backyard could become.'
  function shareBlock() {
    var u = encodeURIComponent
    return '<section class="pi-share reveal in"><div><p class="eyebrow text-bronze-light">Share the free tool</p><h3>Do your friends know how old their deck is?</h3><p>Help other Ottawa homeowners discover their property’s recorded improvement history and explore their backyard’s potential.</p><p class="pi-share-sub">Know someone who recently purchased a home or is considering a backyard renovation? Send them this free resource.</p></div>' +
      '<div class="pi-share-actions"><button type="button" class="btn btn-primary" data-pi-share-native>Share This Free Tool</button>' +
      '<div class="pi-share-row"><a target="_blank" rel="noopener" data-pi-share="facebook" href="https://www.facebook.com/sharer/sharer.php?u=' + u(shareUrl('facebook')) + '">Facebook</a>' +
      '<a target="_blank" rel="noopener" data-pi-share="messenger" href="fb-messenger://share/?link=' + u(shareUrl('messenger')) + '">Messenger</a>' +
      '<a target="_blank" rel="noopener" data-pi-share="whatsapp" href="https://wa.me/?text=' + u(SHARE_TEXT + ' ' + shareUrl('whatsapp')) + '">WhatsApp</a>' +
      '<a data-pi-share="email" href="mailto:?subject=' + u('How old is your deck?') + '&body=' + u(SHARE_TEXT + '\n\n' + shareUrl('email')) + '">Email</a>' +
      '<button type="button" data-pi-share="copy" data-pi-copy="' + esc(shareUrl('copy')) + '">Copy link</button></div><p class="pi-share-note">Shares the public tool only. Your address and results are never included.</p></div></section>'
  }
  function reportActions(opts) {
    var link = state.reportLink ? CFG.toolUrl + '?r=' + encodeURIComponent(state.reportLink) : ''
    var who = [['family', 'Family'], ['spouse', 'Spouse or partner'], ['realtor', 'Realtor'], ['contractor', 'Contractor']]
    return '<div class="pi-actions reveal in">' +
      (opts && opts.emailed ? '<p class="pi-sent"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>' + (opts.emailed === 'live' || opts.emailed === 'outbox' ? 'A copy is on its way to your inbox' + (opts.emailed === 'outbox' ? ' (local test: saved, not sent)' : '') + '.' : opts.emailed === 'demo' ? 'Preview: in the live tool a copy is emailed to you.' : 'Your report is ready below. We could not email it just now.') + '</p>' : '') +
      '<div class="pi-actions-row"><button type="button" class="btn btn-dark" data-pi-pdf>Download PDF</button><button type="button" class="btn btn-outline" data-pi-print>Print report</button>' +
      (link ? '<details class="pi-private"><summary class="btn btn-outline">Share my report privately</summary><div class="pi-private-box"><p>Send your private report link to someone you choose. It works for 30 days and anyone with the link can see this report.</p><div class="pi-private-row">' +
        who.map(function (w) { return '<a data-pi-private="' + w[0] + '" href="mailto:?subject=' + encodeURIComponent('My Ottawa Deck Pro property report') + '&body=' + encodeURIComponent('Here is the property and deck report I got from Ottawa Deck Pro (private link, expires in 30 days):\n\n' + link) + '">' + esc(w[1]) + '</a>' }).join('') +
        '<button type="button" data-pi-private="copy" data-pi-copy="' + esc(link) + '">Copy private link</button>' + (navigator.share ? '<button type="button" data-pi-private="native" data-pi-native-link="' + esc(link) + '">More…</button>' : '') + '</div></div></details>' : '') +
      '</div><p class="pi-small">Download PDF creates your branded report as a file. Print report uses your browser.</p></div>'
  }

  function renderResult(b, opts) {
    var dk = b.deck, ev = b.events, html = ''
    html += '<div class="pi-head reveal in"><div><p class="eyebrow text-bronze-dark">Your property</p><h2 class="pi-addr">' + esc(titleCase(b.address)) + '</h2>' +
      '<p class="pi-meta">' + [esc(b.buildingType), esc(b.municipality), ev.length + ' recorded permit' + (ev.length === 1 ? '' : 's')].filter(Boolean).join(' · ') + '</p></div>' +
      '<div class="pi-head-act"><button type="button" class="btn btn-outline" data-pi-new>New search</button></div></div>'
    html += reportActions(opts)
    if (b.match === 'close') html += '<p class="pi-note">We matched your address to <b>' + esc(titleCase(b.address)) + '</b>. If that is not your street, search again with the street type.</p>'
    // deck card
    if (dk.found && !dk.removed) {
      html += '<article class="pi-deck reveal in"><div class="pi-deck-num"><span>about</span><b>' + dk.yearsSince + '</b><span>year' + (dk.yearsSince === 1 ? '' : 's') + '</span></div><div class="pi-deck-body">' +
        '<p class="eyebrow text-bronze-light">Deck intelligence</p><h3>Your deck permit was issued approximately ' + dk.yearsSince + ' year' + (dk.yearsSince === 1 ? '' : 's') + ' ago.</h3>' +
        '<p class="pi-deck-sub">The actual age of your deck depends on when construction was completed and whether the original deck is still there.</p>' +
        (PLAN() ? PLAN().deckDetailsHtml(dk.details) : '') +
        '<dl class="pi-facts"><div><dt>Recorded permit year</dt><dd>' + dk.latestYear + '</dd></div><div><dt>Years since issued</dt><dd>' + dk.yearsSince + '</dd></div><div><dt>Permit type</dt><dd>' + esc(dk.latestActionLabel) + '</dd></div></dl>' +
        (dk.multiple ? '<div class="pi-multi"><p><b>' + dk.count + ' deck-related permits are on record.</b> Each is listed below. We do not assume which one describes the deck you have today.</p><ul>' + dk.kinds.map(function (k) { return '<li><b>' + k.year + '</b> ' + esc(k.summary) + '</li>' }).join('') + '</ul></div>' : '') +
        '<p class="pi-deck-care"><b>What to consider:</b> ' + esc(BAND_TEXT[dk.band]) + '</p>' +
        '<div class="pi-ctas"><a href="#assess" class="btn btn-primary" data-pi-assess-from-deck>Assess my deck’s condition</a><a href="#pi-cost" class="btn btn-ghost-light">See replacement pricing</a></div></div></article>'
    } else if (dk.found && dk.removed) {
      html += '<article class="pi-deck pi-deck-soft reveal in"><div class="pi-deck-body"><p class="eyebrow text-bronze-light">Deck intelligence</p><h3>The most recent deck record here is a ' + esc(dk.latestActionLabel.toLowerCase()) + ' permit from ' + dk.latestYear + '.</h3><p class="pi-deck-sub">If you have a deck today, it may have been built later without a permit on record, or after the years we cover. The condition check below works either way.</p><div class="pi-ctas"><a href="#assess" class="btn btn-primary">Check my deck’s condition</a><a href="#pi-cost" class="btn btn-ghost-light">Price a new deck</a></div></div></article>'
    } else {
      html += '<article class="pi-deck pi-deck-soft reveal in"><div class="pi-deck-body"><p class="eyebrow text-bronze-light">Deck intelligence</p><h3>No deck permit was found for this address.</h3><p class="pi-deck-sub">' + (dk.supersededOnly ? 'Earlier deck records relate to a building that was later demolished. ' : '') + 'That does not mean there is no deck. Many low, ground-level decks in Ottawa do not need a permit, and older decks may predate our records. Tell us its approximate age in the condition check.</p><div class="pi-ctas"><a href="#assess" class="btn btn-primary">Check my deck’s condition</a><a href="#pi-cost" class="btn btn-ghost-light">Price a new deck</a></div></div></article>'
    }
    // timeline
    html += '<div class="pi-tl-wrap"><div class="pi-tl-head"><h3 class="pi-h3">Recorded improvement timeline</h3><p>Recorded permit events, not verified completed construction.</p></div><ol class="pi-tl">'
    ev.slice().reverse().forEach(function (e) {
      html += '<li class="pi-tl-item g-' + esc(e.group) + (e.superseded ? ' is-old' : '') + '"><span class="pi-tl-year">' + (e.year || 'Date not recorded') + '</span><span class="pi-tl-dot">' + ico(e.group) + '</span><div class="pi-tl-card"><p class="pi-tl-title">' + esc(e.summary) + '</p>' +
        '<p class="pi-tl-tags"><span>' + esc(e.label) + '</span><span>' + esc(e.actionLabel) + '</span>' + (e.superseded ? '<span class="warn">Later replaced or demolished</span>' : '') + (e.confidence === 'medium' ? '<span class="soft">Description may be ambiguous</span>' : '') + (e.partialSource ? '<span class="soft">From a partial year of records</span>' : '') + '</p></div></li>'
    })
    html += '</ol><p class="pi-cov">A permit is not proof the work was built.</p></div>'
    html += bookPanel()
    // ideas
    if (b.ideas && b.ideas.length) {
      html += '<div class="pi-ideas-wrap"><h3 class="pi-h3">Your backyard potential</h3><div class="pi-ideas">' + b.ideas.map(function (i) { return '<article class="pi-idea">' + photoTag(i.id) + '<div><b>' + esc(i.title) + '</b><p>' + esc(i.text) + '</p></div></article>' }).join('') + '</div></div>'
    }
    if (PLAN()) {
      html += '<details class="pi-x" open><summary><span>Recommended for your backyard</span></summary><div data-pi-recs>' + PLAN().recsHtml(b) + '</div><p class="pi-small">Updates when you choose your yard direction or finish the condition check.</p></details>'
      if (b.area) html += '<details class="pi-x"><summary><span>Neighbourhood insights: ' + esc(b.area.name) + '</span></summary>' + PLAN().areaHtml(b.area) + '</details>'
      html += '<p class="pi-plan-link">More for your plan: <a href="#pi-plan">sun and orientation</a> · <a href="#pi-plan-care">lifespan and maintenance</a> · <a href="#pi-plan-cost">10 and 20 year costs</a> · <a href="#pi-plan-check">your checklist</a></p>'
    }
    html += shareBlock()
    resultsBox.innerHTML = html
    buildPrint()
    bump()
    showResults()
    bindResultButtons()
    showPrefill()
  }
  function renderNone(b, q) {
    var outside = b.match === 'outside'
    var html = '<div class="pi-none reveal in"><p class="eyebrow text-bronze-dark">Your property</p><h2 class="pi-addr">' + (outside ? 'Property Insights covers Ottawa only for now.' : 'No matching permit records were found for this address.') + '</h2>' +
      (outside ? '<p>Gatineau and the Outaouais may be added later. You can still check your deck’s condition, price a new deck and get the free planning guide below.</p>' : '<p>This does not mean the property has never had improvements. Records may be incomplete or unavailable, filed under a different address format, or from before our records begin. In Ottawa, many low ground-level decks do not need a permit at all.</p>') +
      '' +
      '<div class="pi-none-age"><label for="pi-manual-age"><b>Know roughly how old your deck is?</b></label><select id="pi-manual-age" class="pi-select"><option value="">Choose an age</option><option value="0-5">Under 5 years</option><option value="5-10">5 to 10 years</option><option value="10-15">10 to 15 years</option><option value="15-20">15 to 20 years</option><option value="20+">Over 20 years</option><option value="none">I don’t have a deck</option></select></div>' +
      bookPanel('Download the free planning guide (PDF)') +
      '<div class="pi-none-grid">' +
      '<a href="#assess" class="pi-none-card"><b>Check your deck’s condition</b><span>Ten quick questions, instant recommendation.</span></a>' +
      '<a href="' + esc(CFG.links.decks) + '" class="pi-none-card"><b>Explore deck replacement options</b><span>Materials, railings and design ideas.</span></a>' +
      '<a href="#report" class="pi-none-card"><b>Get the free planning report</b><span>Your answers and pricing, by email.</span></a></div>' +
      '<p class="pi-tryagain">Typo? <button type="button" data-pi-new>Search again</button> with the street type or your postal code.</p></div>'
    resultsBox.innerHTML = html
    showResults()
    bindResultButtons()
    var sel = $('#pi-manual-age')
    sel && sel.addEventListener('change', function () {
      if (sel.value === 'none') { pick('has', 'no') } else if (sel.value) { pick('has', 'yes'); pick('age', sel.value) }
      if (sel.value) { $('#assess').scrollIntoView({ behavior: 'smooth' }) }
    })
    showPrefill()
  }
  function showResults() {
    resultsSec.hidden = false
    resultsSec.focus({ preventScroll: true })
    resultsSec.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  function doPrint(kind) { d.documentElement.classList.add('pi-printing'); buildPrint(); track('property_report_print'); setTimeout(function () { window.print(); setTimeout(function () { d.documentElement.classList.remove('pi-printing') }, 800) }, 60) }
  // real one-click PDF, generated on the server (server/pdf.mjs). The preview demo has no server, so it falls back to printing.
  function downloadPdf(btn) {
    track('property_pdf_download', { with_report: state.reportLink ? 'yes' : 'no' })
    if (demo) { doPrint('print'); return }
    var label = btn.textContent; btn.disabled = true; btn.textContent = 'Preparing your PDF…'
    var a = state.assessment, c = state.calcTouched ? calcSnap() : null, extra = window.PIPlan ? window.PIPlan.pdfInputs() : {}
    var body = Object.assign({ r: state.reportLink || '', e: state.estimateToken || '', first: state.contact ? state.contact.first : '', assessment: a ? { result: a.result, hazard: a.hazard, material: a.material, reasons: a.reasons } : null, calc: c && c.price ? { price: c.price, selections: c.selections } : null }, extra)
    fetch('/api/property/pdf', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (res) {
      if (!res.ok) return res.json().then(function (j) { throw new Error(j.error || 'failed') })
      return res.blob()
    }).then(function (blob) {
      var url = URL.createObjectURL(blob), link = d.createElement('a')
      link.href = url; link.download = 'Ottawa-Deck-Pro-Property-Report.pdf'; d.body.appendChild(link); link.click(); link.remove()
      setTimeout(function () { URL.revokeObjectURL(url) }, 4000)
      btn.disabled = false; btn.textContent = label
    }).catch(function (e) { btn.disabled = false; btn.textContent = label; var m = e.message && e.message !== 'failed' ? e.message : 'We could not create your PDF just now. Please try Print report instead.'; var sp = btn.parentNode.querySelector('.pi-pdf-err'); if (!sp) { sp = d.createElement('span'); sp.className = 'pi-pdf-err'; sp.setAttribute('role', 'alert'); btn.insertAdjacentElement('afterend', sp) } sp.textContent = m })
  }
  function copy(text, el) { var done = function () { var o = el.textContent; el.textContent = 'Copied'; setTimeout(function () { el.textContent = o }, 1600) }; if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { prompt('Copy this link', text) }); else prompt('Copy this link', text) }
  function bindResultButtons() {
    $$('[data-pi-print]', resultsBox).forEach(function (b) { b.addEventListener('click', function () { doPrint('print') }) })
    $$('[data-pi-pdf]', resultsBox).forEach(function (b) { b.addEventListener('click', function () { downloadPdf(b) }) })
    $$('[data-pi-new]', resultsBox).forEach(function (b) { b.addEventListener('click', function () { form.scrollIntoView({ behavior: 'smooth' }); setTimeout(function () { form.street.focus(); form.street.select() }, 400) }) })
    $$('[data-pi-copy]', resultsBox).forEach(function (b) { b.addEventListener('click', function () { copy(b.getAttribute('data-pi-copy'), b) }) })
    $$('[data-pi-share]', resultsBox).forEach(function (b) { b.addEventListener('click', function () { track('property_tool_share', { channel: b.getAttribute('data-pi-share') }) }) })
    $$('[data-pi-private]', resultsBox).forEach(function (b) { b.addEventListener('click', function () { track('property_report_shared', { recipient: b.getAttribute('data-pi-private') }) }) })
    $$('[data-pi-native-link]', resultsBox).forEach(function (b) { b.addEventListener('click', function () { navigator.share({ title: 'My Ottawa Deck Pro property report', text: 'My property and deck report (private link, expires in 30 days)', url: b.getAttribute('data-pi-native-link') }).catch(function () {}) }) })
    var nat = $('[data-pi-share-native]', resultsBox)
    nat && nat.addEventListener('click', function () {
      track('property_tool_share', { channel: 'native' })
      if (navigator.share) navigator.share({ title: 'How old is your deck?', text: SHARE_TEXT, url: shareUrl('native') }).catch(function () {})
      else copy(shareUrl('copy'), nat)
    })
    var a = $('[data-pi-assess-from-deck]', resultsBox)
    a && a.addEventListener('click', function () { var y = state.result && state.result.deck.yearsSince; pick('has', 'yes'); if (y != null) pick('age', y < 5 ? '0-5' : y < 10 ? '5-10' : y < 15 ? '10-15' : y < 20 ? '15-20' : '20+') })
  }

  // ---------- printable report ("Download PDF" and "Print report") ----------
  function buildPrint() {
    var b = state.result; if (!b) return
    var box = $('#pi-print'); if (!box) { box = d.createElement('div'); box.id = 'pi-print'; box.setAttribute('aria-hidden', 'true'); d.body.appendChild(box) }
    var dk = b.deck, a = state.assessment, c = state.calcTouched ? calcSnap() : null
    var today = new Date().toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })
    var brand = '<div class="pr-brand"><img src="' + esc(CFG.logo) + '" alt=""><span>OTTAWA DECK PRO</span></div>'
    var foot = '<div class="pr-foot">Ottawa Deck Pro · ' + esc(CFG.phone) + ' · hello@ottawadeckpro.ca · ottawadeckpro.ca</div>'
    var page = function (inner) { return '<section class="pr-page">' + brand + inner + foot + '</section>' }
    var deckTxt = dk.found && !dk.removed ? '<p class="pr-big">About <b>' + dk.yearsSince + '</b> years since your deck permit (' + dk.latestYear + ')</p><p>The actual age of your deck depends on when construction was completed and whether the original deck is still there.</p>' + (dk.multiple ? '<ul>' + dk.kinds.map(function (k) { return '<li><b>' + k.year + '</b> ' + esc(k.summary) + '</li>' }).join('') + '</ul>' : '') + '<p><b>What to consider:</b> ' + esc(BAND_TEXT[dk.band]) + '</p>'
      : dk.found ? '<p>The most recent deck record is a ' + esc(dk.latestActionLabel.toLowerCase()) + ' permit from ' + dk.latestYear + '.</p>' : '<p>No deck permit was found in the records we have. Many low ground-level decks do not need a permit, and older decks may predate our records.</p>'
    var rec = a ? REC[a.result] : null
    var mats = (CFG.materials || []).map(function (m) { return '<tr><td><b>' + esc(m.label) + '</b></td><td>$' + m.low + ' to $' + m.high + (m.plus ? '+' : '') + ' / sq ft</td><td>' + esc(m.note) + '</td></tr>' }).join('')
    box.innerHTML =
      '<section class="pr-page pr-cover"><img class="pr-cover-img" src="' + esc(CFG.coverPhoto) + '" alt=""><div class="pr-cover-in">' + brand + '<p class="pr-kicker">Personalized Property &amp; Outdoor Living Report</p><h1>' + esc(titleCase(b.address)) + '</h1><p class="pr-sub">' + esc([b.buildingType, b.municipality].filter(Boolean).join(' · ')) + '</p><p class="pr-date">Prepared ' + today + (state.contact ? ' for ' + esc(state.contact.first) : '') + '</p><p class="pr-cov">' + esc(coverageNote(b.coverage)) + '</p></div></section>' +
      page('<h2>Recorded improvement timeline</h2><p class="pr-muted">Recorded permit events, not verified completed construction.</p><table class="pr-tl">' + b.events.map(function (e) { return '<tr><td class="y">' + (e.year || 'n/a') + '</td><td>' + esc(e.summary) + (e.superseded ? ' <i>(later replaced or demolished)</i>' : '') + '</td></tr>' }).join('') + '</table><h2>Deck insights</h2>' + deckTxt) +
      page('<h2>Condition and recommendations</h2>' + (rec ? '<p class="pr-big"><b>' + esc(rec[0]) + '</b></p><p>' + esc(rec[1]) + '</p>' + (a.reasons.length ? '<ul>' + a.reasons.map(function (x) { return '<li>' + esc(x) + '</li>' }).join('') + '</ul>' : '') + (a.hazard ? '<p class="pr-warn"><b>Safety note:</b> based on what you reported, avoid using the affected part of the deck until it has been professionally assessed.</p>' : '') : '<p>Complete the deck condition check on the Property Insights page to add your answers to this report.</p>') +
        '<div class="pr-grid"><div><b>Maintenance</b><p>Cosmetic wear only: clean, refinish wood on schedule and check railings, stairs and connections every year.</p></div><div><b>Repairs</b><p>Damage in specific spots: a professional assessment tells you whether targeted repairs will do.</p></div><div><b>Resurfacing</b><p>New boards and railings on a sound frame. The structure must be professionally assessed first.</p></div><div><b>Replacement</b><p>Structural concerns, widespread wear or a new layout. Start with an on-site assessment.</p></div></div>' +
        '<p class="pr-muted">Preliminary recommendation based on homeowner answers. Not a structural inspection or certification.</p>') +
      page('<h2>What a new deck could cost today</h2>' + (c && c.price ? '<p class="pr-big">Your preliminary price: <b>' + esc(c.price) + '</b></p><p class="pr-muted">' + esc(c.selections) + '</p>' : '<p>Use the deck cost calculator on the Property Insights page for a preliminary price.</p>') + '<table class="pr-mat">' + mats + '</table><p class="pr-muted">' + esc(CFG.prelim) + '</p>' +
        '<h2>Your outdoor living opportunities</h2><div class="pr-ideas">' + (b.ideas || []).map(function (i) { var p = PHOTO[i.id] || PHOTO.lighting; return '<div>' + (p ? '<img src="' + esc(p.src) + '" alt="">' : '') + '<b>' + esc(i.title) + '</b><p>' + esc(i.text) + '</p></div>' }).join('') + '</div>') +
      (PLAN() ? PLAN().printPages(page) : '') +
      page('<h2>Recommended next steps</h2><ol class="pr-steps"><li><b>Plan your investment.</b> Instant online pricing, or a quick call with our team.</li><li><b>Meet your deck experts.</b> A complimentary visit to measure and talk through ideas.</li><li><b>Visualize your project.</b> A detailed estimate, a 2D layout and realistic 3D renderings.</li><li><b>Bring it to life.</b> Approve your proposal and our crew builds it.</li></ol>' +
        '<div class="pr-cta"><div><p class="pr-big"><b>Your complimentary estimate</b></p><p>Call or text ' + esc(CFG.phone) + ', email hello@ottawadeckpro.ca or scan the code to start planning at ottawadeckpro.ca/property-insights.</p><p>Ottawa Deck Pro, 6930 Fallowfield Road, Ottawa, ON</p></div><img src="' + esc(CFG.qr) + '" alt="QR code to ottawadeckpro.ca/property-insights"></div>' +
        '<div class="pr-photos">' + (CFG.reportPhotos || []).map(function (p) { return '<img src="' + esc(p) + '" alt="">' }).join('') + '</div>' +
        '<p class="pr-legal">' + 'A permit is not proof the work was built. Not an official City of Ottawa document. This report is not a property inspection, a structural assessment, a certification or a title search. Pricing is preliminary and subject to site conditions, design, structural requirements and final scope. ' + esc(CFG.licence) + '</p>')
  }

  function titleCase(s) { return String(s || '').toLowerCase().replace(/\b([a-z])/g, function (m) { return m.toUpperCase() }).replace(/\bUnit\b/, 'unit').replace(/\b(St|Ave|Dr|Rd|Cres|Crt|Cir|Pl|Terr|Blvd|Priv|Hts|Pky|Sq|Pk) ?(N|S|E|W)?$/i, function (m) { return m }).replace(/\b([NSEW])$/, function (m) { return m.toUpperCase() }) }

  // ---------- condition check ----------
  var aForm = $('[data-pi-assess]'), aOut = $('[data-pi-assess-out]'), aBar = $('[data-pi-assess-bar]'), aDeckOnly = $('[data-pi-if-deck]')
  function val(n) { var el = aForm && aForm.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : '' }
  function pick(n, v) { var el = aForm && aForm.querySelector('input[name="' + n + '"][value="' + v + '"]'); if (el) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })) } }
  var AGE_LABEL = { '0-5': 'under 5 years', '5-10': '5 to 10 years', '10-15': '10 to 15 years', '15-20': '15 to 20 years', '20+': 'over 20 years', unknown: '' }
  function assess() {
    var has = val('has'), r = { reasons: [], hazard: false, result: '' }
    if (has === 'no') { r.result = 'new_build'; r.reasons.push('No existing deck'); return r }
    var age = val('age'), mat = val('material'), boards = val('boards'), rot = val('rot'), rail = val('rail'), stairs = val('stairs'), move = val('move'), upkeep = val('upkeep'), layout = val('layout')
    var s = 0, structural = false
    if (boards === 'many') { s += 2; r.reasons.push('Many boards cracked, splintered or deteriorating') } else if (boards === 'some') { s += 1; r.reasons.push('A few damaged boards') }
    if (rot === 'widespread') { s += 3; structural = true; r.reasons.push('Rot or soft wood in many places') } else if (rot === 'some') { s += 2; r.reasons.push('Rot or soft wood in spots') }
    if (rail === 'yes') { s += 2; structural = true; r.reasons.push('Loose railings') }
    if (stairs === 'unstable') { s += 3; structural = true; r.reasons.push('Damaged or unstable stairs') } else if (stairs === 'worn') { s += 1; r.reasons.push('Worn stairs') }
    if (move === 'yes') { s += 3; structural = true; r.reasons.push('Noticeable movement, sagging or uneven surfaces') } else if (move === 'some') { s += 2; r.reasons.push('Some movement or uneven areas') }
    if (upkeep === 'lots') { s += 2; r.reasons.push('Maintenance has become a lot of work') } else if (upkeep === 'some') { s += 1; r.reasons.push('Maintenance is becoming a chore') }
    if (age === '20+') { s += 3; r.reasons.push('Deck is over 20 years old') } else if (age === '15-20') { s += 2; r.reasons.push('Deck is 15 to 20 years old') } else if (age === '10-15') { s += 1; r.reasons.push('Deck is 10 to 15 years old') }
    r.hazard = (move === 'yes' || stairs === 'unstable' || rail === 'yes' || rot === 'widespread')
    if (layout === 'yes') { r.result = 'replacement'; r.reasons.unshift('You want a new size or layout') }
    else if (structural) r.result = (s >= 6 || age === '20+' || age === '15-20' || rot === 'widespread') ? 'replacement' : 'repairs'
    else if ((boards === 'many' || upkeep === 'lots') && age !== '20+') r.result = 'resurfacing'
    else if (s >= 6 || (age === '20+' && s >= 5)) r.result = 'replacement'
    else if (s >= 2) r.result = 'repairs'
    else r.result = 'maintenance'
    if (r.result === 'maintenance' && (mat === 'composite' || mat === 'pvc')) r.reasons.push((mat === 'pvc' ? 'PVC' : 'Composite') + ' boards need no staining or sealing')
    if (layout === 'maybe' && r.result !== 'replacement') r.reasons.push('You might change the layout: ask about replacement options too')
    if (has === 'unsure') r.reasons.push('Not sure there is a deck: an on-site visit will confirm what is there')
    r.age = AGE_LABEL[age] || ''
    r.material = mat
    return r
  }
  var REC = {
    maintenance: ['Maintenance', 'Your answers point to mostly cosmetic wear. Keep the deck clean, refinish wood on schedule and look over railings, stairs and connections every spring.', 'Get maintenance advice', '#estimate'],
    repairs: ['Repairs', 'Your answers point to wear in specific areas. A professional assessment will tell you whether targeted repairs are the right fix.', 'Request a Professional Deck Assessment', '#estimate'],
    resurfacing: ['Resurfacing', 'New boards and railings on your existing frame can give you a new deck surface for less than a full rebuild. Before resurfacing, the framing, footings, connections and overall structure must be professionally assessed to confirm they can be kept.', 'Explore Deck Replacement Options', '#pi-cost'],
    replacement: ['Replacement', 'Your answers point to substantial wear, structural concerns or a new design. The best next steps are an on-site professional assessment and preliminary replacement pricing.', 'See replacement pricing', '#pi-cost'],
    new_build: ['New deck construction', 'Start with a size and material for preliminary pricing, then a complimentary design consultation with a 2D layout and 3D renderings.', 'Start Planning Your New Deck', '#pi-cost'],
  }
  var aStarted = false
  if (aForm) {
    aForm.addEventListener('change', function () {
      if (!aStarted) { aStarted = true; track('deck_condition_assessment_started') }
      var has = val('has'); if (aDeckOnly) aDeckOnly.hidden = has === 'no'
      var groups = $$('[data-q]', aForm).filter(function (f) { return !f.closest('[hidden]') }), done = groups.filter(function (f) { return f.querySelector('input:checked') }).length
      if (aBar) aBar.style.width = Math.round(100 * done / Math.max(1, groups.length)) + '%'
    })
    aForm.addEventListener('submit', function (e) {
      e.preventDefault()
      if (!val('has')) { aOut.hidden = false; aOut.innerHTML = '<p class="pi-warn">Start with question 1: do you currently have a deck?</p>'; return }
      var r = assess(); state.assessment = r
      var rec = REC[r.result]
      aOut.hidden = false
      aOut.innerHTML = '<p class="eyebrow text-bronze-dark">Your preliminary recommendation</p><h3 class="pi-rec-title">' + esc(rec[0]) + '</h3><p>' + esc(rec[1]) + '</p>' +
        (r.reasons.length ? '<ul class="pi-reasons">' + r.reasons.map(function (x) { return '<li>' + esc(x) + '</li>' }).join('') + '</ul>' : '') +
        (r.hazard ? '<p class="pi-hazard"><b>Safety note:</b> based on what you reported, avoid using the affected part of the deck until it has been professionally assessed.</p>' : '') +
        '<p class="pi-small">This is a preliminary recommendation based on your answers. It is not a structural inspection and it does not confirm that a deck is safe.</p>' +
        '<div class="pi-ctas"><a href="' + rec[3] + '" class="btn btn-primary"' + (rec[3] === '#estimate' ? ' data-pi-est' : '') + '>' + esc(rec[2]) + '</a><a href="#report" class="btn btn-outline">Email me my report</a></div>'
      aOut.focus({ preventScroll: true })
      aOut.scrollIntoView({ behavior: 'smooth', block: 'center' })
      track('deck_condition_assessment_completed', { recommendation: r.result, safety_note: r.hazard ? 'yes' : 'no' })
      showPrefill()
      bump()
    })
  }

  // ---------- calculator (site.js runs it; we only read the result) ----------
  var calcRoot = $('#pi-cost [data-calc]'), cStarted = false, cDone = false, cTimer
  function calcSnap() {
    if (!calcRoot) return null
    var total = $('[data-calc-total]', calcRoot), l = $('[data-calc-l]', calcRoot), w = $('[data-calc-w]', calcRoot)
    var mat = calcRoot.querySelector('input[data-calc-group="mat"]:checked'), rail = calcRoot.querySelector('input[data-calc-group="rail"]:checked'), st = calcRoot.querySelector('input[data-calc-group="stairs"]:checked')
    var lbl = function (inp) { var s = inp && (inp.parentNode.querySelector('.calc-mat-name') || inp.parentNode.querySelector('span')); return s ? s.textContent.trim() : '' }
    return { price: total ? total.textContent.trim() : '', l: l && l.value, w: w && w.value, material: lbl(mat), selections: (l && w ? l.value + ' x ' + w.value + ' ft ' : '') + [lbl(mat) + ' deck', lbl(rail).toLowerCase() + ' railing', 'stairs: ' + lbl(st).toLowerCase()].join(', ') }
  }
  if (calcRoot) {
    var onCalc = function () {
      if (!cStarted) { cStarted = true; track('property_calculator_started') }
      state.calcTouched = true
      clearTimeout(cTimer); cTimer = setTimeout(function () { if (!cDone) { cDone = true; var s = calcSnap(); track('property_calculator_completed', { material: s && s.material }) } showPrefill(); bump() }, 1500)
    }
    calcRoot.addEventListener('input', onCalc); calcRoot.addEventListener('change', onCalc)
  }

  // ---------- report ----------
  var rForm = $('[data-pi-report]'), rStatus = $('[data-pi-report-status]')
  function attribution() {
    var o = {}; try { var u = new URLSearchParams(location.search); ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { if (u.get(k)) o[k] = u.get(k).slice(0, 60) }) } catch (e) {}
    if (!o.utm_source) { try { var a = JSON.parse(localStorage.getItem('odp_attr_v1') || '{}'); var t = a.last || a.first || {}; if (t.utm_source) o.utm_source = String(t.utm_source).slice(0, 60) } catch (e) {} } // read only
    if (REF) o.ref = REF
    if (PI_SRC) o.pi_src = PI_SRC
    return o
  }
  rForm && rForm.addEventListener('submit', function (e) {
    e.preventDefault()
    var ok = true
    ;['first', 'email'].forEach(function (n) { var inp = rForm[n], f = inp.closest('.field'), v = inp.value.trim(), bad = !v || (n === 'email' && !/^\S+@\S+\.\S+$/.test(v)); f.classList.toggle('invalid', bad); if (bad) ok = false })
    if (!ok) { rStatus.textContent = 'Please add your first name and a valid email.'; return }
    if (rForm.website.value) return
    var consent = rForm.consent.checked
    var q = state.query || {}
    var a = state.assessment ? { result: state.assessment.result, age: state.assessment.age, hazard: state.assessment.hazard, reasons: state.assessment.reasons } : null
    var c = state.calcTouched ? calcSnap() : null
    var btn = rForm.querySelector('button[type=submit]'); btn.disabled = true; rStatus.textContent = 'Preparing your report…'
    track('property_report_requested', { with_lookup: q.street ? 'yes' : 'no', with_assessment: a ? 'yes' : 'no', with_calculator: c ? 'yes' : 'no' })
    if (consent) track('property_marketing_opt_in')
    var send = demo ? Promise.resolve({ status: 200, body: { ok: true, demo: true } }) : post('/api/property/report', { first: rForm.first.value.trim(), email: rForm.email.value.trim(), phone: rForm.phone.value.trim(), consent: consent, consent_text: CFG.consentText, street: q.street || '', unit: q.unit || '', postal: q.postal || '', assessment: a, calc: c, attribution: attribution(), timeframe: rForm.timeframe ? rForm.timeframe.value : '', region: state.result ? state.result.region : '', updated: !!state.unlocked, hp: '' })
    send.then(function (res) {
      btn.disabled = false
      if (res.body && res.body.ok) { if (res.body.estimateToken) state.estimateToken = res.body.estimateToken; state.contact = state.contact || { first: rForm.first.value.trim(), email: rForm.email.value.trim() }; rForm.classList.add('sent'); rStatus.innerHTML = '<b>Your report is on its way.</b> Check your inbox in a few minutes' + (res.body.demo ? ' (preview: nothing was sent)' : '') + '.'; return }
      if (res.body && res.body.code === 'cap') { showCap(rStatus, res.body.error); return }
      rStatus.textContent = (res.body && res.body.error) || 'Something went wrong. Please call ' + CFG.phone + '.'
    }).catch(function () { btn.disabled = false; rStatus.textContent = 'We could not send your report just now. Please try again or call ' + CFG.phone + '.' })
  })

  // ---------- estimate form: carry results in, only on request ----------
  var preWrap = $('[data-pi-prefill-wrap]')
  function showPrefill() { if (preWrap && (state.result || state.query || state.assessment || state.calcTouched)) preWrap.hidden = false }
  var preBtn = $('[data-pi-prefill]')
  preBtn && preBtn.addEventListener('click', function () {
    var sec = $('#estimate'); if (!sec) return
    var tab = sec.querySelector('[data-lead-tab="residential"]'); if (tab && !tab.classList.contains('on')) tab.click()
    var f = sec.querySelector('form[data-form="residential"]'); if (!f) return
    var lines = ['From Property Insights:']
    var r = state.result, q = state.query, a = state.assessment, c = state.calcTouched ? calcSnap() : null
    if (r) { lines.push('Address searched: ' + titleCase(r.address)); lines.push(r.deck.found && !r.deck.removed ? 'Deck permit on record: ' + r.deck.latestYear + ' (about ' + r.deck.yearsSince + ' years ago)' : 'No current deck permit on record') }
    else if (q) lines.push('Address searched: ' + q.street + (q.unit ? ' unit ' + q.unit : '') + ' (no permit records found)')
    if (a) { lines.push('Condition check: ' + REC[a.result][0] + (a.age ? ', deck about ' + a.age : '') + (a.hazard ? ' (possible structural concern reported)' : '')); if (a.reasons.length) lines.push('Reported: ' + a.reasons.slice(0, 5).join('; ')) }
    if (c && c.price) lines.push('Calculator: ' + c.selections + '. Preliminary price ' + c.price)
    var svc = f.querySelector('select[name="service"]'); if (svc && !svc.value) { svc.value = 'Deck'; svc.dispatchEvent(new Event('input', { bubbles: true })); svc.dispatchEvent(new Event('change', { bubbles: true })) }
    var area = f.querySelector('input[name="area"]'); if (area && !area.value && (r || q)) area.value = r ? titleCase(r.address) : q.street
    if (c) { var size = f.querySelector('input[name="size"]'); if (size && !size.value && c.l) size.value = c.l + ' × ' + c.w + ' ft'; var chip = f.querySelector('[data-ef-choice="material"] [data-value="' + (c.material === 'Pressure-treated' ? 'Pressure-treated' : c.material) + '"]'); if (chip && !chip.classList.contains('on')) chip.click() }
    var msg = f.querySelector('textarea[name="message"]'); if (msg) { var add = lines.join('\n'); msg.value = msg.value && msg.value.indexOf('From Property Insights:') < 0 ? msg.value + '\n\n' + add : add; var det = msg.closest('details'); if (det) det.open = true }
    preBtn.textContent = 'Added. Review below before sending'; preBtn.disabled = true
    f.scrollIntoView({ behavior: 'smooth', block: 'start' })
    track('property_estimate_clicked', { source: 'prefill' })
  })
  d.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-pi-est]'); if (a) track('property_estimate_clicked', { source: 'cta' }) })

  // ---------- Book my free estimate: short form, same pipeline as the site's estimate form ----------
  var bookWrap = $('[data-pi-book-wrap]'), bf = $('[data-pi-book-form]')
  function openBook(src, pre) {
    if (!bookWrap || !bf) return
    bookWrap.hidden = false
    var c = state.contact || {}; try { if (!c.first) c = JSON.parse(sessionStorage.getItem('pi_contact') || '{}') || {} } catch (e) {}
    pre = pre || {}
    if (pre.t || state.estimateToken) bf.t.value = pre.t || state.estimateToken
    if (state.reportLink && bf.r) bf.r.value = state.reportLink
    if (pre.first || c.first) bf.first.value = pre.first || c.first
    if (pre.email || c.email) bf.email.value = pre.email || c.email
    var addr = pre.address || (state.result && state.result.address ? titleCase(state.result.address) + (state.result.municipality ? ', ' + state.result.municipality : '') : (form && form.street && form.street.value ? form.street.value.trim() + (form.unit && form.unit.value ? ' unit ' + form.unit.value.trim() : '') : ''))
    if (addr && !bf.address.value) bf.address.value = addr
    if (state.assessment && state.assessment.result) bf.condition.value = state.assessment.result
    var preNote = $('[data-pi-book-pre]', bf); if (preNote) preNote.hidden = !(bf.first.value && bf.email.value && bf.address.value)
    bookWrap.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setTimeout(function () { var target = !bf.first.value ? bf.first : bf.phone; try { target.focus({ preventScroll: true }) } catch (e) {} }, 600)
    track('property_estimate_clicked', { source: src || 'button' })
  }
  d.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-pi-book]'); if (b) { e.preventDefault(); openBook('panel') } })
  if (bf) {
    var drop = $('[data-pi-drop]', bf), dropText = $('[data-pi-drop-text]', bf)
    if (drop) drop.querySelector('input[type=file]').addEventListener('change', function () { var n = this.files.length; dropText.textContent = n ? n + ' photo' + (n === 1 ? '' : 's') + ' added' : 'Add photos of your yard or deck' })
    bf.addEventListener('submit', function (e) {
      e.preventDefault()
      var st = $('[data-pi-book-status]', bf), ok = true
      ;[['first', function (v) { return !!v }], ['email', function (v) { return /^\S+@\S+\.\S+$/.test(v) }], ['address', function (v) { return !!v }], ['phone', function (v) { return v.replace(/\D/g, '').length >= 10 }]].forEach(function (x) { var inp = bf[x[0]], bad = !x[1](inp.value.trim()); inp.closest('.field').classList.toggle('invalid', bad); if (bad) ok = false })
      var want = bf.querySelector('input[name=want]:checked'); bf.querySelector('.pi-want').classList.toggle('invalid', !want); if (!want) ok = false
      if (!ok) { st.textContent = 'Please fill in the highlighted fields.'; var bad = bf.querySelector('.invalid'); if (bad) { bad.scrollIntoView({ behavior: 'smooth', block: 'center' }); var bi = bad.querySelector('input,select,textarea'); if (bi) setTimeout(function () { try { bi.focus({ preventScroll: true }) } catch (x) {} }, 400) } return }
      if (bf.company_website.value) return
      var btn = bf.querySelector('button[type=submit]'); btn.disabled = true; btn.classList.add('busy'); st.textContent = 'Sending…'
      var data = new FormData(bf); try { data.append('attribution', JSON.stringify(attribution())) } catch (x) {}
      var done = function (preview) {
        var first = bf.first.value.trim().replace(/[<>&"]/g, '')
        bf.innerHTML = '<div class="ef-done"><div class="ef-done-check"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></div><p class="mt-4 font-display text-[24px] font-extrabold">Thanks' + (first ? ' ' + esc(first) : '') + ', your request is in.</p><p class="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-graphite/70">A member of our team will call you within 24 hours to plan your free estimate. A confirmation is on its way to your inbox.</p>' + (preview ? '<p class="mt-4 text-[12px] text-graphite/45">Preview: nothing was sent.</p>' : '') + '</div>'
        if (!preview && window.gtag) window.gtag('event', 'generate_lead', { form_name: 'property_insights' }) // same event as the site's estimate form
        if (!preview && window.fbq) window.fbq('track', 'Lead')
      }
      if (demo || CFG.preview) return done(true)
      fetch('/api/property/estimate', { method: 'POST', body: data }).then(function (res) { return res.json().then(function (j) { return { status: res.status, body: j } }) }).then(function (r) {
        btn.disabled = false; btn.classList.remove('busy')
        if (r.body && r.body.ok) return done(false)
        st.textContent = (r.body && r.body.error) || 'Something went wrong. Please call ' + CFG.phone + '.'
      }).catch(function () { btn.disabled = false; btn.classList.remove('busy'); st.textContent = 'We could not send your request just now. Please call ' + CFG.phone + '.' })
    })
  }
  var et = params.get('e')
  if (et && bf && params.get('r')) {
    // "View your full report" from the email: keep the pre-fill ready for the Book button, without opening the form
    try { params.delete('e'); history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash) } catch (e) {}
    if (!demo && !CFG.preview) fetch('/api/property/estimate-start', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: et }) }).then(function (res) { return res.json() }).then(function (j) {
      if (j && j.ok) { state.estimateToken = et; state.contact = { first: j.first, email: j.email } }
    }).catch(function () {})
  } else if (et && bf) {
    try { params.delete('e'); history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash) } catch (e) {} // keep the token out of history and screenshots
    if (demo || CFG.preview) openBook('link', { first: 'Sam', email: 'sam@example.com', address: '122 Osprey Cres, Kanata' })
    else fetch('/api/property/estimate-start', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: et }) }).then(function (res) { return res.json() }).then(function (j) {
      if (j && j.ok) { state.estimateToken = et; openBook('link', { t: et, first: j.first, email: j.email, address: j.address }) }
      else { openBook('link'); var st = $('[data-pi-book-status]', bf); if (st) st.textContent = (j && j.error) || 'This link has expired. Please fill in your details.' }
    }).catch(function () { openBook('link') })
  } else if (location.hash === '#book' && bf) openBook('hash')

  // ---------- arrivals: private report link (?r=) and the homepage address box ----------
  var r = params.get('r')
  if (r && !demo) {
    try { params.delete('r'); history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash) } catch (e) {} // keep the private link out of history and screenshots
    fetch('/api/property/view', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ r: r }) }).then(function (res) { return res.json() }).then(function (b) {
      if (!b.ok) { setStatus(b.error || 'This report link is no longer valid.', true); return }
      state.result = b; state.reportLink = r; state.unlocked = true // opened from the emailed link: the first report was already sent
      renderResult(b, null)
      resultsBox.insertAdjacentHTML('afterbegin', '<p class="pi-note">You are viewing a private Property Insights report. The link works until ' + esc(b.linkExpires) + '.</p>')
      track('property_report_view', {})
    }).catch(function () {})
  }
  try { var pre = sessionStorage.getItem('pi_address'); if (pre && form) { sessionStorage.removeItem('pi_address'); var pa = {}; try { pa = JSON.parse(pre) } catch (x) { pa = { street: pre } } if (typeof pa === 'string') pa = { street: pa }; form.street.value = pa.street || ''; if (pa.unit && form.unit) form.unit.value = pa.unit; if (pa.postal && form.postal) form.postal.value = pa.postal; if ((pa.unit || pa.postal) && form.querySelector('details.pi-more')) form.querySelector('details.pi-more').open = true; if (pa.start && form.street.value) { form.confirm.checked = true; setTimeout(function () { form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true })) }, 50) } else { setTimeout(function () { form.confirm.focus() }, 300); setStatus('Confirm the box below, then tap Discover My Property.') } } } catch (e) {}
})()
