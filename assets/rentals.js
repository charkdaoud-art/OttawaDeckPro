/* Rentals storefront (handoff doc v1.1). Calendar, live quote and request forms on /rentals pages.
   Every price, total, unit count and date shown here comes from the CRM through /api/rentals/*; this script never calculates a price. */
(function () {
  'use strict'
  var d = document
  var PHONE = '613-639-1744'
  var ev = function (name, params) { try { if (window.gtag) window.gtag('event', name, params || {}) } catch (e) {} }
  var money = function (n) { var v = Number(n || 0); return '$' + v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',') }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  var uuid = function () { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16) }) }
  var todayISO = function () { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date()) }
  var iso = function (dt) { return dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0') + '-' + String(dt.getUTCDate()).padStart(2, '0') }
  var parse = function (s) { var p = s.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])) }
  var addDays = function (s, n) { return iso(new Date(parse(s).getTime() + n * 864e5)) }
  var nice = function (s) { return s ? parse(s).toLocaleDateString('en-CA', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }) : '' }

  // marketplace and category pages
  if (d.querySelector('.rent-grid') && !d.querySelector('[data-rent-panel]')) ev('rental_view_list', { page_path: location.pathname })

  // gallery thumbnails
  d.querySelectorAll('[data-rent-thumb]').forEach(function (b) {
    b.addEventListener('click', function () {
      var main = d.querySelector('[data-rent-main]'); if (!main) return
      main.src = b.getAttribute('data-rent-thumb'); main.alt = b.getAttribute('data-alt') || ''
      d.querySelectorAll('[data-rent-thumb]').forEach(function (x) { x.removeAttribute('aria-current') }); b.setAttribute('aria-current', 'true')
    })
  })

  var dataEl = d.getElementById('rent-data')
  if (!dataEl) return
  var P = {}; try { P = JSON.parse(dataEl.textContent) } catch (e) { return }
  ev('rental_view_item', { item_id: P.slug, item_name: P.name, item_category: P.category })

  var form = d.querySelector('[data-rent-quote]')
  var result = d.querySelector('[data-rent-result]')
  var reqBtn = d.querySelector('[data-rent-open="quote"]')
  var lastQuote = null, lastBody = null, quoteFailed = false, calcUsed = false, availSent = false

  // ---------- attribution (same fields the site keeps for deck leads; browser only) ----------
  function attribution() {
    var st = {}; try { st = JSON.parse(localStorage.getItem('odp_attr_v1') || '{}') || {} } catch (e) {}
    var f = st.first || {}, l = st.last || {}
    var out = { landing_page: l.landing || f.landing || '', submission_page: location.pathname, referrer: l.referrer || f.referrer || '', first_seen_at: f.at || '', reported_source: '' }
    ;['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid', 'fbclid'].forEach(function (k) { out[k] = l[k] || f[k] || '' })
    return out
  }

  // ---------- quote form ----------
  if (form) {
    var startIn = form.querySelector('[name="start"]'), endIn = form.querySelector('[name="end"]')
    var min = todayISO(); startIn.min = min; endIn.min = min
    var addr = form.querySelector('[data-rent-address]')
    var syncAddr = function () { var odp = (form.querySelector('[name="delivery"]:checked') || {}).value === 'odp' || (form.querySelector('[name="pickup"]:checked') || {}).value === 'odp'; if (addr) addr.hidden = !odp }
    syncAddr()

    // calendar (availability from the CRM; unavailable days can't be picked)
    var cal = form.querySelector('[data-rent-cal]')
    var first = P.nextAvailableDate && P.nextAvailableDate > min ? P.nextAvailableDate : min
    var view = parse(first.slice(0, 8) + '01')
    var avail = {}
    var unitsWanted = function () { return lastQuote && lastQuote.units ? lastQuote.units : 1 }
    function loadMonth() {
      if (!cal) return
      var from = iso(view), to = addDays(iso(new Date(Date.UTC(view.getUTCFullYear(), view.getUTCMonth() + 1, 0))), 0)
      fetch('/api/rentals/products/' + encodeURIComponent(P.slug) + '/availability?from=' + from + '&to=' + to).then(function (r) { return r.ok ? r.json() : null }).then(function (j) {
        if (j && j.days) j.days.forEach(function (x) { avail[x.date] = x })
        drawCal()
      }).catch(function () { drawCal() })
      drawCal()
    }
    function drawCal() {
      var y = view.getUTCFullYear(), m = view.getUTCMonth()
      var days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7
      var s = startIn.value, e = endIn.value
      var h = '<div class="rent-cal-head"><button type="button" data-cal="-1" aria-label="Previous month">&lsaquo;</button><span>' + view.toLocaleDateString('en-CA', { timeZone: 'UTC', month: 'long', year: 'numeric' }) + '</span><button type="button" data-cal="1" aria-label="Next month">&rsaquo;</button></div><div class="rent-cal-grid">'
      ;['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach(function (w) { h += '<span class="dow">' + w + '</span>' })
      for (var i = 0; i < lead; i++) h += '<span></span>'
      for (var dd = 1; dd <= days; dd++) {
        var ds = iso(new Date(Date.UTC(y, m, dd))), a = avail[ds]
        var off = ds < min || (a && (a.state === 'unavailable' || (a.unitsFree != null && a.unitsFree < unitsWanted())))
        var cls = ds === s ? 'is-start' : ds === e ? 'is-end' : s && e && ds > s && ds < e ? 'in-range' : ''
        h += '<button type="button" data-day="' + ds + '" class="' + cls + '"' + (off ? ' disabled aria-label="' + ds + ' unavailable"' : ' aria-label="' + ds + '"') + '>' + dd + '</button>'
      }
      h += '</div><p class="rent-cal-legend">Crossed-out dates are unavailable. Tap a start date, then an end date.</p>'
      cal.innerHTML = h
    }
    if (cal) {
      cal.addEventListener('click', function (e2) {
        var nav = e2.target.closest('[data-cal]'); if (nav) { view = new Date(Date.UTC(view.getUTCFullYear(), view.getUTCMonth() + Number(nav.getAttribute('data-cal')), 1)); loadMonth(); return }
        var b = e2.target.closest('[data-day]'); if (!b || b.disabled) return
        var ds = b.getAttribute('data-day')
        if (!startIn.value || (startIn.value && endIn.value) || ds < startIn.value) { startIn.value = ds; endIn.value = '' }
        else endIn.value = ds
        if (!availSent) { availSent = true; ev('rental_check_availability', { item_id: P.slug }) }
        drawCal(); schedule()
      })
      loadMonth()
    }

    var timer = null, seq = 0
    function schedule() { clearTimeout(timer); timer = setTimeout(getQuote, 300) }
    form.addEventListener('input', function (e3) { if (e3.target.name === 'delivery' || e3.target.name === 'pickup') syncAddr(); if (e3.target === startIn || e3.target === endIn) { if (startIn.value && endIn.value && endIn.value < startIn.value) endIn.value = startIn.value; drawCal() } schedule() })
    form.addEventListener('change', function (e4) { if (e4.target.name === 'delivery' || e4.target.name === 'pickup') syncAddr(); schedule() })
    form.addEventListener('submit', function (e5) { e5.preventDefault(); getQuote() })

    function body() {
      var v = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : '' }
      var b = { slug: P.slug, start: startIn.value || null, end: endIn.value || null, startTime: v('startTime') || null, endTime: v('endTime') || null, longTerm: !!(form.querySelector('[name="longTerm"]') || {}).checked }
      if (P.pricingModel === 'per_unit_packages') b.linearFeet = Number(v('linearFeet')) || null
      b.transport = { delivery: (form.querySelector('[name="delivery"]:checked') || {}).value || 'odp', pickup: (form.querySelector('[name="pickup"]:checked') || {}).value || 'odp' }
      b.services = [].slice.call(form.querySelectorAll('[name="service"]:checked')).map(function (x) { return x.value })
      b.accessories = [].slice.call(form.querySelectorAll('[name="accessory"]:checked')).map(function (x) { var q = form.querySelector('[name="qty-' + x.value + '"]'); return { code: x.value, qty: q ? Math.max(1, Number(q.value) || 1) : 1 } })
      var pr = (form.querySelector('[name="protection"]:checked') || {}).value
      b.protection = !pr ? null : pr === 'own_insurance' ? { choice: 'own_insurance' } : { choice: 'waiver', level: pr.split(':')[1] }
      // the city box is pre-filled with Ottawa: only a street or postal code counts as an address the CRM should measure
      b.deliveryAddress = v('street') || v('postalCode') ? { street: v('street'), city: v('city'), postalCode: v('postalCode') } : {}
      return b
    }
    function markBad(fields) {
      form.querySelectorAll('.is-bad').forEach(function (x) { x.classList.remove('is-bad') })
      ;(fields || []).forEach(function (f) { var el = form.querySelector('[name="' + f.replace(/^deliveryAddress\./, '') + '"]'); if (el && el.closest('.rent-field')) el.closest('.rent-field').classList.add('is-bad') })
    }
    function getQuote() {
      var b = body()
      if (!b.start || !b.end) { result.innerHTML = '<p class="rent-hint">Choose your start and end dates to see the price.</p>'; return }
      if (P.pricingModel === 'per_unit_packages' && !b.linearFeet) { result.innerHTML = '<p class="rent-hint">Enter how many feet of fence you need.</p>'; return }
      var my = ++seq
      result.classList.add('is-loading')
      fetch('/api/rentals/quote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j } }) }).then(function (x) {
        if (my !== seq) return
        result.classList.remove('is-loading')
        if (!x.ok) return showError(x.status, x.j && x.j.error)
        quoteFailed = false; markBad([]); lastQuote = x.j; lastBody = b
        render(x.j)
        if (!calcUsed) { calcUsed = true; ev('rental_calculator_use', { item_id: P.slug }) }
      }).catch(function () { if (my === seq) { result.classList.remove('is-loading'); showError(503) } })
    }
    function showError(status, err) {
      lastQuote = null
      var code = err && err.code
      if (code === 'validation_failed') {
        markBad(err.fields)
        var f = (err.fields || [])[0] || ''
        var msg = /start|end/.test(f) ? 'Check your dates: the start must be today or later and the end on or after the start.' : /linearFeet/.test(f) ? 'Enter how many feet of fence you need.' : /protection/.test(f) ? 'Choose the damage waiver or your own insurance.' : /accessor|service/.test(f) ? 'One of the options you picked isn\'t available. Please change it.' : /transport/.test(f) ? 'This item needs to be delivered and collected by our team.' : 'Please check your choices.'
        result.innerHTML = '<p class="rent-warn">' + esc(msg) + '</p>'
        if (reqBtn) reqBtn.disabled = true
        return
      }
      if (code === 'rate_limited' || status === 429) { result.innerHTML = '<p class="rent-warn">Lots of price checks in a row. Wait a few seconds and try again.</p>'; return }
      quoteFailed = true
      result.innerHTML = '<p class="rent-warn">Live pricing isn\'t available right now. Request a quote and we\'ll reply with a price, or call ' + PHONE + '.</p>'
      if (reqBtn) reqBtn.disabled = false
    }
    function render(q) {
      var h = ''
      if (q.warnings && q.warnings.length) h += q.warnings.filter(function (w) { return typeof w === 'string' && /\s/.test(w) }).map(function (w) { return '<p class="rent-warn">' + esc(w) + '</p>' }).join('')
      if (!q.available && q.availabilityNote) h += '<p class="rent-warn">' + esc(q.availabilityNote) + ' You can still request this quote or join the waitlist.</p>'
      if (q.units && q.unitLabel) h += '<p class="rent-note" style="margin:0 0 8px">' + esc(q.units) + ' ' + esc(q.unitLabel) + 's' + (q.linearFeetSupplied ? ', ' + esc(q.linearFeetSupplied) + ' ft of fence supplied' : '') + '. ' + esc(q.durationLabel || '') + '</p>'
      else if (q.durationLabel) h += '<p class="rent-note" style="margin:0 0 8px">' + esc(q.durationLabel) + '</p>'
      h += '<table><tbody>' + (q.lines || []).map(function (l) { return '<tr><td>' + esc(l.label) + '</td><td>' + money(l.amount) + '</td></tr>' }).join('')
      h += '<tr class="sub"><td>Subtotal</td><td>' + money(q.subtotal) + '</td></tr><tr><td>HST</td><td>' + money(q.hst) + '</td></tr><tr class="total"><td>Estimated total</td><td>' + money(q.totalWithHst) + '</td></tr></tbody></table>'
      if (q.recurring) h += '<p class="rent-note"><strong>' + esc(q.recurring.label) + '</strong>, billed monthly. Delivery, installation and pickup are one-time charges.</p>'
      if (q.transport && q.transport.status === 'custom_quote') h += '<p class="rent-note">We\'ll confirm the delivery cost for this address. It isn\'t included in the total above.</p>'
      if (q.reservationDeposit) h += '<p class="rent-note">Reservation deposit: ' + money(q.reservationDeposit) + ', applied to your rental.</p>'
      if (q.securityDeposit) h += '<p class="rent-note">Refundable security deposit: ' + money(q.securityDeposit) + ', collected shortly before your rental starts.</p>'
      else if (q.securityDepositNote) h += '<p class="rent-note">Security deposit: ' + esc(q.securityDepositNote) + '.</p>'
      if (q.protection && q.protection.choice === 'own_insurance') h += '<p class="rent-note">Own insurance: you\'ll upload your certificate when you book, and our office approves it before the booking is final.</p>'
      if (q.afterReturnCharges && q.afterReturnCharges.length) h += '<p class="rent-note">Billed after return if they apply: ' + q.afterReturnCharges.map(function (a) { return esc(a.label) }).join('; ') + '.</p>'
      if (q.longTermOption) h += '<p class="rent-note">Renting 3 months or more? ' + esc(q.longTermOption.label) + '.</p>'
      result.innerHTML = h
      if (reqBtn) reqBtn.disabled = false
    }
  }

  // ---------- request a quote / join the waitlist ----------
  var dlg = d.querySelector('[data-rent-dialog]')
  var rform = d.querySelector('[data-rent-request]')
  var mode = 'quote'
  function open(m) {
    if (!dlg) return
    mode = m
    var t = dlg.querySelector('[data-rent-title]'), sum = dlg.querySelector('[data-rent-summary]'), datesOnly = dlg.querySelector('[data-rent-dates-only]')
    t.textContent = m === 'waitlist' ? 'Join the waitlist' : 'Request this quote'
    var b = lastBody || {}
    var lines = []
    if (b.start && b.end) lines.push(nice(b.start) + ' to ' + nice(b.end))
    if (lastQuote && mode === 'quote') lines.push((lastQuote.units && lastQuote.unitLabel ? lastQuote.units + ' ' + lastQuote.unitLabel + 's, ' : '') + 'estimated total ' + money(lastQuote.totalWithHst) + ' with HST')
    sum.innerHTML = lines.length ? lines.map(esc).join('<br>') : ''
    datesOnly.hidden = !!(b.start && b.end)
    dlg.querySelector('[data-rent-err]').textContent = ''
    rform.hidden = false; dlg.querySelector('[data-rent-thanks]').hidden = true
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '')
    var n = rform.querySelector('[name="name"]'); setTimeout(function () { n && n.focus() }, 50)
  }
  d.querySelectorAll('[data-rent-open]').forEach(function (b) { b.addEventListener('click', function () { if (!b.disabled) open(b.getAttribute('data-rent-open')) }) })

  if (rform) rform.addEventListener('submit', function (e) {
    e.preventDefault()
    var v = function (n) { var el = rform.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : '' }
    var err = rform.querySelector('[data-rent-err]')
    rform.querySelectorAll('.is-bad').forEach(function (x) { x.classList.remove('is-bad') })
    var bad = []
    if (!v('name')) bad.push('name')
    if (!v('email') && !v('phone')) bad.push('email')
    if (v('email') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))) bad.push('email')
    if (bad.length) { bad.forEach(function (f) { var el = rform.querySelector('[name="' + f + '"]'); el && el.closest('.rent-field').classList.add('is-bad') }); err.textContent = bad.indexOf('name') >= 0 ? 'Please add your name.' : 'Please add a valid email or a phone number.'; return }
    var b = lastBody || {}
    var payload = {
      type: mode, slug: P.slug, quoteToken: mode === 'quote' && lastQuote ? lastQuote.quoteToken : null,
      start: b.start || null, end: b.end || null, linearFeet: b.linearFeet || null, datesText: v('datesText'),
      projectType: v('projectType') || null,
      customer: { name: v('name'), company: v('company'), email: v('email'), phone: v('phone') },
      projectAddress: b.deliveryAddress || {}, notes: v('notes'), marketingConsent: !!(rform.querySelector('[name="marketingConsent"]') || {}).checked,
      company_website: v('company_website'), attribution: attribution(), page: location.pathname,
    }
    var btn = rform.querySelector('[data-rent-submit]'); btn.disabled = true; btn.textContent = 'Sending...'; err.textContent = ''
    fetch('/api/rentals/requests', { method: 'POST', headers: { 'content-type': 'application/json', 'Idempotency-Key': uuid() }, body: JSON.stringify(payload) }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j } }) }).then(function (x) {
      btn.disabled = false; btn.textContent = 'Send request'
      if (x.ok) {
        ev(mode === 'waitlist' ? 'rental_waitlist_join' : 'rental_quote_request', { item_id: P.slug })
        var th = dlg.querySelector('[data-rent-thanks]')
        th.innerHTML = mode === 'waitlist'
          ? '<h2>You\'re on the waitlist</h2><p>We\'ll email you as soon as the ' + esc(P.name) + ' can be booked for your dates. Reference ' + esc(x.j.requestId) + '.</p><button type="button" class="btn btn-dark mt-5" data-rent-close>Done</button>'
          : '<h2>Thanks, we\'ve got your request</h2><p>Our team will review your quote for the ' + esc(P.name) + ' and get back to you. We\'ve sent a copy to your email if you gave one. Reference ' + esc(x.j.requestId) + '.</p><button type="button" class="btn btn-dark mt-5" data-rent-close>Done</button>'
        rform.hidden = true; th.hidden = false
        th.querySelector('[data-rent-close]').addEventListener('click', function () { dlg.close ? dlg.close() : dlg.removeAttribute('open') })
        return
      }
      var e2 = x.j && x.j.error
      if (e2 && e2.code === 'validation_failed') { err.textContent = 'Please check your name and contact details.'; return }
      if (e2 && e2.code === 'rate_limited') { err.textContent = 'Too many requests in a row. Please wait a minute and try again.'; return }
      err.innerHTML = 'We couldn\'t send that. Please call <a class="underline" href="tel:6136391744">' + PHONE + '</a> or email <a class="underline" href="mailto:hello@ottawadeckpro.ca">hello@ottawadeckpro.ca</a>.' + (e2 && e2.backup ? ' We\'ve also passed your details to our team.' : '')
    }).catch(function () {
      btn.disabled = false; btn.textContent = 'Send request'
      err.innerHTML = 'We couldn\'t send that. Please call <a class="underline" href="tel:6136391744">' + PHONE + '</a> or email <a class="underline" href="mailto:hello@ottawadeckpro.ca">hello@ottawadeckpro.ca</a>.'
    })
  })
})()
