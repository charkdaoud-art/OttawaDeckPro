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

  // ---------- Stripe return pages ----------
  var ret = d.querySelector('[data-bk-return]')
  if (ret) { bookingReturn(ret.getAttribute('data-bk-return')); return }
  function saved() { try { return JSON.parse(sessionStorage.getItem('odp_rent_bk') || 'null') } catch (e) { return null } }
  function bookingReturn(kind) {
    var q = new URLSearchParams(location.search), ref = q.get('ref') || '', token = q.get('token') || ''
    var info = saved(); if (info && info.ref !== ref) info = null
    if (kind === 'cancelled') {
      var a = d.querySelector('[data-bk-back-link]')
      if (a && info && /^\/rentals\/[a-z0-9-]+$/.test(info.path || '')) { a.href = info.path; a.textContent = 'Back to the ' + info.name }
      return
    }
    var box = d.querySelector('[data-bk-status]'), h1 = d.querySelector('[data-bk-h1]'), sub = d.querySelector('[data-bk-sub]'), test = d.querySelector('[data-bk-test]')
    var set = function (h, s2, body) { h1.textContent = h; sub.textContent = s2; box.innerHTML = body }
    var call = '<p class="mt-4 text-[15px]">Questions? Call <a class="underline" href="tel:6136391744">' + PHONE + '</a> or email <a class="underline" href="mailto:hello@ottawadeckpro.ca">hello@ottawadeckpro.ca</a>' + (ref ? ' and mention reference ' + esc(ref) : '') + '.</p>'
    if (!/^[A-Z]{2}-\d{4}-\d{1,8}$/.test(ref) || !token) { set('We couldn\'t find that booking', 'The link looks incomplete.', call); return }
    var tries = 0, started = Date.now()
    function poll() {
      tries++
      fetch('/api/rentals/reservations/' + encodeURIComponent(ref) + '?token=' + encodeURIComponent(token), { cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j } }) }).then(function (x) {
        if (x.ok && x.j.testMode && test) test.hidden = false
        if (x.status === 404) return set('We couldn\'t find that booking', 'The link may have expired.', call)
        var r = x.ok ? x.j : null, st = r && r.status
        if (st === 'confirmed') {
          set('Booking confirmed', 'Your ' + (r.productName || 'rental') + ' is booked. We\'ve emailed your confirmation and signed agreement.',
            '<dl class="bk-dl"><dt>Reference</dt><dd>' + esc(r.reference) + '</dd>' + (r.start ? '<dt>Dates</dt><dd>' + esc(nice(String(r.start).slice(0, 10)) + ' to ' + nice(String(r.end).slice(0, 10))) + '</dd>' : '') + '<dt>Paid today</dt><dd>' + money(r.paid) + '</dd><dt>Balance</dt><dd>' + money(r.balance) + '</dd></dl>' +
            (r.agreementPdfUrl ? '<a class="btn btn-primary mt-5" href="' + esc(r.agreementPdfUrl) + '" target="_blank" rel="noopener">Download your signed agreement (PDF)</a>' : '') + call)
          try { if (!sessionStorage.getItem('odp_rent_conf_' + ref)) { sessionStorage.setItem('odp_rent_conf_' + ref, '1'); ev('rental_reservation_confirmed', { transaction_id: ref, value: info && info.value ? Number(info.value) : undefined, currency: 'CAD', item_id: info && info.slug }) } } catch (e) {}
          return
        }
        if (st === 'awaiting_approval') return set('Request received', 'We\'ll confirm within one business day.', '<p>Reference ' + esc(ref) + '. We\'ll email you as soon as our office reviews your booking.</p>' + call)
        if (st === 'payment_failed') return set('Payment didn\'t go through', 'Nothing was charged and your dates were released.', '<p>You can book again with another card.</p>' + (info ? '<a class="btn btn-primary mt-5" href="' + esc(info.path) + '">Back to the ' + esc(info.name) + '</a>' : '') + call)
        if (st === 'expired' || st === 'cancelled') return set(st === 'expired' ? 'This booking expired' : 'This booking was cancelled', 'Your dates were released.', (info ? '<a class="btn btn-primary" href="' + esc(info.path) + '">Back to the ' + esc(info.name) + '</a>' : '<a class="btn btn-primary" href="/rentals">Back to rentals</a>') + call)
        if (Date.now() - started < 30000) return setTimeout(poll, 2000)
        set('Still confirming your payment', 'This can take a few minutes.', '<p>We haven\'t received the payment confirmation yet. You\'ll get an email as soon as it arrives. Reference ' + esc(ref) + '.</p>' + call)
      }).catch(function () {
        if (Date.now() - started < 30000) return setTimeout(poll, 2000)
        set('We couldn\'t check your booking', 'Our booking system isn\'t responding.', '<p>If you paid, you\'ll get a confirmation email shortly. Reference ' + esc(ref) + '.</p>' + call)
      })
    }
    poll()
  }

  var dataEl = d.getElementById('rent-data')
  if (!dataEl) return
  var P = {}; try { P = JSON.parse(dataEl.textContent) } catch (e) { return }
  ev('rental_view_item', { item_id: P.slug, item_name: P.name, item_category: P.category })

  var form = d.querySelector('[data-rent-quote]')
  var result = d.querySelector('[data-rent-result]')
  var reqBtn = d.querySelector('[data-rent-open="quote"]')
  var resBtn = d.querySelector('[data-rent-reserve]'), resHint = d.querySelector('[data-rent-reserve-hint]'), resHintText = resHint ? resHint.textContent : ''
  var syncReserve = function () { if (!resBtn) return; var q = lastQuote; resBtn.disabled = !q || q.available === false || !(q.bookingMode === 'reserve' || q.bookingMode === 'approval') || (q.transport && q.transport.status === 'custom_quote'); if (resHint && q && !resBtn.disabled) { resHint.className = 'rent-hint text-center'; resHint.textContent = q.bookingMode === 'approval' ? 'We hold your dates while our office reviews your booking.' : resHintText } }
  var lastQuote = null, lastBody = null, quoteFailed = false, calcUsed = false, availSent = false
  var renderPanel = function () {}, requote = function () {}, reloadCal = function () {}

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
        syncReserve()
        return
      }
      if (code === 'rate_limited' || status === 429) { result.innerHTML = '<p class="rent-warn">Lots of price checks in a row. Wait a few seconds and try again.</p>'; return }
      quoteFailed = true; syncReserve()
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
      syncReserve()
    }
    renderPanel = render; requote = getQuote; reloadCal = function () { avail = {}; loadMonth() }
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
  // ---------- Phase 2: hold, details, agreement, signature, Stripe Checkout (bookingMode reserve or approval) ----------
  var bk = d.querySelector('[data-bk]')
  if (resBtn && bk) (function () {
    var det = bk.querySelector('[data-bk-details]'), sign = bk.querySelector('[data-bk-sign]'), done = bk.querySelector('[data-bk-done]')
    var timerEl = bk.querySelector('[data-bk-timer]'), qBox = bk.querySelector('[data-bk-quote]'), err1 = bk.querySelector('[data-bk-err]'), err2 = bk.querySelector('[data-bk-err2]')
    var hold = null, bq = null, base = null, agreement = null, coiId = null, tick = null, redirecting = false, resKey = null, qSeq = 0, qTimer = null, qBusy = false
    var CALL = ' Call <a class="underline" href="tel:6136391744">' + PHONE + '</a> if you need a hand.'
    var post = function (url, body, key) { return fetch(url, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, key ? { 'Idempotency-Key': key } : {}), body: JSON.stringify(body) }).then(function (r) { return r.json().catch(function () { return {} }).then(function (j) { return { ok: r.ok, status: r.status, j: j } }) }) }
    var say = function (msg, warn) { if (!resHint) return; resHint.className = warn ? 'rent-warn' : 'rent-hint text-center'; resHint.innerHTML = msg }
    var val = function (f, n) { var el = f.querySelector('[name="' + n + '"]'); return el ? String(el.value || '').trim() : '' }
    var radio = function (f, n) { return (f.querySelector('[name="' + n + '"]:checked') || {}).value || '' }
    var setRadio = function (f, n, v) { var el = f.querySelector('[name="' + n + '"][value="' + v + '"]'); if (el && !el.closest('[hidden]')) el.checked = true }

    // 1. Reserve: hold the quote on screen
    resBtn.addEventListener('click', function () {
      if (!lastQuote || resBtn.disabled) return
      var label = resBtn.textContent; resBtn.disabled = true; resBtn.textContent = 'Holding your dates...'
      post('/api/rentals/holds', { quoteToken: lastQuote.quoteToken }, uuid()).then(function (x) {
        resBtn.textContent = label
        if (x.ok) { startBooking(x.j); return }
        var e = x.j && x.j.error || {}
        if (e.code === 'price_changed' && e.quote) { lastQuote = e.quote; renderPanel(e.quote); say('The price changed since you checked. The new price is shown above. Tap Reserve again to hold it.', true); return }
        if (e.code === 'not_available') { reloadCal(); syncReserve(); resBtn.disabled = true; say('Those dates were just taken.' + (e.nextAvailable ? ' Next available: ' + esc(nice(String(e.nextAvailable).slice(0, 10))) + '.' : '') + ' Pick other dates or request a quote.', true); return }
        if (e.code === 'quote_expired') { requote(); say('Your price was refreshed. Check it and tap Reserve again.', true); return }
        if (e.code === 'booking_disabled' || e.code === 'booking_closed') { resBtn.hidden = true; say('Online booking isn\'t open for this item right now. Request a quote and we\'ll confirm your dates.', true); return }
        syncReserve(); say(x.status === 429 ? 'Too many tries in a row. Wait a minute and try again.' : 'We couldn\'t hold your dates right now. Try again or request a quote.' + CALL, true)
      }).catch(function () { resBtn.textContent = label; syncReserve(); say('We couldn\'t reach our booking system. Try again or request a quote.' + CALL, true) })
    })

    function startBooking(h) {
      hold = h; bq = h.quote || lastQuote; base = JSON.parse(JSON.stringify(lastBody || {})); coiId = null; resKey = uuid(); redirecting = false
      say(resHintText)
      bk.querySelector('[data-bk-dates]').textContent = nice(base.start) + ' to ' + nice(base.end) + (bq.durationLabel ? ', ' + bq.durationLabel : '')
      // carry the panel's choices over
      setRadio(det, 'bk_delivery', base.transport ? base.transport.delivery : 'odp'); setRadio(det, 'bk_pickup', base.transport ? base.transport.pickup : 'odp')
      var a = base.deliveryAddress || {}
      det.querySelector('[name="street"]').value = a.street || ''; det.querySelector('[name="city"]').value = a.city || (form && val(form, 'city')) || 'Ottawa'; det.querySelector('[name="postalCode"]').value = a.postalCode || ''
      det.querySelectorAll('[name="bk_service"]').forEach(function (c) { c.checked = (base.services || []).indexOf(c.value) >= 0 })
      var pr = base.protection; if (pr) setRadio(det, 'bk_protection', pr.choice === 'own_insurance' ? 'own_insurance' : 'waiver:' + pr.level)
      var st = det.querySelector('[data-bk-coi-status]'); if (st) st.textContent = 'Our office checks your certificate before the booking is final.'
      var fi = det.querySelector('[name="coi"]'); if (fi) fi.value = ''
      det.hidden = false; sign.hidden = true; done.hidden = true; err1.textContent = ''; err2.textContent = ''
      step('details'); syncDetails(); showQuote(bq)
      loadAgreement()
      ev('rental_checkout_start', { item_id: P.slug, value: Number(bq.subtotal) || undefined, currency: 'CAD' })
      if (bk.showModal) bk.showModal(); else bk.setAttribute('open', '')
      clearInterval(tick); tick = setInterval(countdown, 1000); countdown()
    }
    function step(name) {
      bk.querySelectorAll('[data-bk-dot]').forEach(function (li) { if (li.getAttribute('data-bk-dot') === name) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current') })
      bk.scrollTop = 0
    }
    function countdown() {
      if (!hold) return
      var left = Math.max(0, Math.floor((Date.parse(hold.expiresAt) - Date.now()) / 1000))
      timerEl.textContent = left ? 'Your dates are held for ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : ''
      timerEl.classList.toggle('is-urgent', left < 120)
      if (!left) expired()
    }
    function expired() {
      clearInterval(tick); hold = null; timerEl.textContent = ''
      det.hidden = true; sign.hidden = true; done.hidden = false
      done.innerHTML = '<h2>Your hold expired</h2><p>We released your dates after 15 minutes. Nothing was charged. You can hold them again if they\'re still free.</p><button type="button" class="btn btn-primary mt-5" data-bk-restart>Check the dates again</button>'
      done.querySelector('[data-bk-restart]').addEventListener('click', function () { closeDialog(); reloadCal(); requote() })
    }

    // 2. Details: every change re-quotes with the held dates and quantity
    function syncDetails() {
      var dl = radio(det, 'bk_delivery') || 'odp', pk = radio(det, 'bk_pickup') || 'odp'
      det.querySelector('[data-bk-address]').hidden = !(dl === 'odp' || pk === 'odp')
      det.querySelector('[data-bk-window-label]').textContent = dl === 'odp' ? 'Delivery window' : 'Pickup time at our yard'
      var coi = det.querySelector('[data-bk-coi]'); if (coi) coi.hidden = radio(det, 'bk_protection') !== 'own_insurance'
      var reqs = (P.requirements || []).filter(function (r) { var to = r.appliesTo || 'all'; return to === 'all' || (to === 'customer_pickup' && dl === 'customer') || (to === 'customer_return' && pk === 'customer') || (to === 'delivery' && dl === 'odp') })
      var wrap = det.querySelector('[data-bk-reqs]'), list = det.querySelector('[data-bk-reqs-list]'), keep = {}
      list.querySelectorAll('[data-req]').forEach(function (el) { keep[el.getAttribute('data-req')] = el.value })
      list.innerHTML = reqs.map(function (r) { return '<label class="rent-field"><span>' + esc(r.label) + (r.required ? '' : ' (optional)') + '</span><input type="text" maxlength="500" data-req="' + esc(r.code) + '"' + (r.required ? ' data-required' : '') + ' value="' + esc(keep[r.code] || '') + '">' + (r.help ? '<small class="rent-hint">' + esc(r.help) + '</small>' : '') + '</label>' }).join('')
      wrap.hidden = !reqs.length
    }
    function bookingBody() {
      var b = JSON.parse(JSON.stringify(base))
      b.transport = { delivery: radio(det, 'bk_delivery') || 'odp', pickup: radio(det, 'bk_pickup') || 'odp' }
      var street = val(det, 'street'), pc = val(det, 'postalCode')
      b.deliveryAddress = street || pc ? { street: street, city: val(det, 'city'), postalCode: pc } : {}
      var optional = [].slice.call(det.querySelectorAll('[name="bk_service"]')).map(function (c) { return c.value })
      b.services = (base.services || []).filter(function (c) { return optional.indexOf(c) < 0 }).concat([].slice.call(det.querySelectorAll('[name="bk_service"]:checked')).map(function (c) { return c.value }))
      var pr = radio(det, 'bk_protection')
      if (pr) b.protection = pr === 'own_insurance' ? { choice: 'own_insurance' } : { choice: 'waiver', level: pr.split(':')[1] }
      return b
    }
    function requoteBooking() {
      var my = ++qSeq; qBusy = true; qBox.classList.add('is-loading')
      return post('/api/rentals/quote', bookingBody()).then(function (x) {
        if (my !== qSeq) return
        qBusy = false; qBox.classList.remove('is-loading')
        if (x.ok) { bq = x.j; showQuote(bq); err1.textContent = ''; return }
        var e = x.j && x.j.error || {}
        bq = null
        qBox.innerHTML = '<p class="rent-warn">' + (e.code === 'validation_failed' ? (/protection/.test((e.fields || []).join()) ? 'Choose the damage waiver or your own insurance.' : /deliveryAddress|transport/.test((e.fields || []).join()) ? 'Check the delivery address.' : 'Please check your choices.') : 'We couldn\'t update the price. Try again in a moment.') + '</p>'
      }).catch(function () { if (my === qSeq) { qBusy = false; qBox.classList.remove('is-loading'); bq = null; qBox.innerHTML = '<p class="rent-warn">We couldn\'t update the price. Check your connection and try again.</p>' } })
    }
    function lines(q) {
      var h = '<table><tbody>' + (q.lines || []).map(function (l) { return '<tr><td>' + esc(l.label) + '</td><td>' + money(l.amount) + '</td></tr>' }).join('')
      h += '<tr class="sub"><td>Subtotal</td><td>' + money(q.subtotal) + '</td></tr><tr><td>HST</td><td>' + money(q.hst) + '</td></tr><tr class="total"><td>Total</td><td>' + money(q.totalWithHst) + '</td></tr></tbody></table>'
      if (q.transport && q.transport.status === 'custom_quote') h += '<p class="rent-warn">We need to confirm delivery to this address, so it can\'t be booked online. Close this and request a quote instead.</p>'
      return h
    }
    function showQuote(q) { qBox.innerHTML = lines(q); if (q.protection && q.protection.choice === 'own_insurance') qBox.innerHTML += '<p class="rent-note">With your own insurance, our office approves your certificate before the booking is final. No payment until then.</p>' }
    det.addEventListener('change', function (e) {
      if (e.target.name === 'coi') return uploadCoi(e.target)
      if (e.target.hasAttribute('data-req') || e.target.name === 'instructions' || e.target.name === 'preferredWindow') return
      syncDetails(); clearTimeout(qTimer); qTimer = setTimeout(requoteBooking, 250)
    })
    det.addEventListener('input', function (e) { if (/^(street|postalCode|city)$/.test(e.target.name)) { clearTimeout(qTimer); qTimer = setTimeout(requoteBooking, 600) } })

    function uploadCoi(input) {
      var st = det.querySelector('[data-bk-coi-status]'), f = input.files && input.files[0]
      coiId = null
      if (!f) return
      if (!/\.(pdf|jpe?g|png)$/i.test(f.name)) { st.innerHTML = '<span class="rent-warn">Please upload a PDF, JPG or PNG.</span>'; input.value = ''; return }
      if (f.size > 10 * 1024 * 1024) { st.innerHTML = '<span class="rent-warn">That file is over 10 MB. Please upload a smaller copy.</span>'; input.value = ''; return }
      st.textContent = 'Uploading ' + f.name + '...'
      var fd = new FormData(); fd.append('purpose', 'coi'); fd.append('file', f, f.name)
      fetch('/api/rentals/uploads', { method: 'POST', body: fd }).then(function (r) { return r.json().catch(function () { return {} }).then(function (j) { return { ok: r.ok, j: j } }) }).then(function (x) {
        if (x.ok && x.j.uploadId) { coiId = x.j.uploadId; st.textContent = 'Uploaded: ' + (x.j.fileName || f.name) + '. Our office checks it before the booking is final.'; return }
        var e = x.j && x.j.error || {}
        st.innerHTML = '<span class="rent-warn">' + (e.file === 'size' ? 'That file is over 10 MB. Please upload a smaller copy.' : e.file === 'type' ? 'Please upload a PDF, JPG or PNG.' : 'We couldn\'t upload that file. Please try again.') + '</span>'
        input.value = ''
      }).catch(function () { st.innerHTML = '<span class="rent-warn">We couldn\'t upload that file. Please try again.</span>'; input.value = '' })
    }

    det.addEventListener('submit', function (e) {
      e.preventDefault(); err1.textContent = ''
      det.querySelectorAll('.is-bad').forEach(function (x) { x.classList.remove('is-bad') })
      var bad = function (el, msg) { if (el && el.closest('.rent-field')) el.closest('.rent-field').classList.add('is-bad'); err1.textContent = msg; if (el) el.focus() }
      var b = bookingBody()
      if ((b.transport.delivery === 'odp' || b.transport.pickup === 'odp') && (!val(det, 'street') || !val(det, 'city'))) return bad(det.querySelector(val(det, 'street') ? '[name="city"]' : '[name="street"]'), 'Add the street address and city for delivery.')
      var missing = [].slice.call(det.querySelectorAll('[data-req][data-required]')).filter(function (i) { return !i.value.trim() })[0]
      if (missing) return bad(missing, 'Please answer: ' + missing.closest('.rent-field').querySelector('span').textContent)
      if (det.querySelector('[name="bk_protection"]') && !radio(det, 'bk_protection')) return bad(null, 'Choose the damage waiver or your own insurance.')
      if (radio(det, 'bk_protection') === 'own_insurance' && !coiId) return bad(det.querySelector('[name="coi"]'), 'Upload your certificate of insurance.')
      if (qBusy) { err1.textContent = 'Updating your price, one moment...'; return }
      if (!bq) return bad(null, 'We need an up-to-date price first. Check your choices.')
      if (bq.transport && bq.transport.status === 'custom_quote') return bad(null, 'We need to confirm delivery to this address, so it can\'t be booked online. Request a quote instead.')
      det.hidden = true; sign.hidden = false; step('agreement'); showSign()
    })

    // 3. Agreement and signature
    function loadAgreement() {
      agreement = null
      var box = sign.querySelector('[data-bk-agreement]'); box.innerHTML = '<p class="rent-hint">Loading the agreement...</p>'
      return fetch('/api/rentals/agreements/' + encodeURIComponent(P.slug), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status) }).then(function (a) {
        agreement = a
        bk.querySelector('[data-bk-test]').hidden = a.status !== 'draft'
        box.innerHTML = (a.status === 'draft' ? '<p class="bk-draft">Draft agreement, not binding</p>' : '') + (a.html || '') + '<p class="rent-hint">Version ' + esc(a.version) + '</p>'
      }).catch(function () { box.innerHTML = '<p class="rent-warn">We couldn\'t load the agreement. <button type="button" class="underline" data-bk-retry>Try again</button></p>'; box.querySelector('[data-bk-retry]').addEventListener('click', loadAgreement) })
    }
    function showSign() {
      var q = bq, approval = q.bookingMode === 'approval'
      var m = lines(q)
      if (q.reservationDeposit) m += '<p class="rent-note"><strong>' + (approval ? 'Reservation deposit once approved: ' : 'Due now, reservation deposit: ') + money(q.reservationDeposit) + '</strong>, applied to your rental. Balance ' + money(Number(q.totalWithHst) - Number(q.reservationDeposit)) + ' before ' + (radio(det, 'bk_delivery') === 'odp' ? 'delivery' : 'pickup') + '.</p>'
      if (q.securityDeposit) m += '<p class="rent-note">Refundable security deposit: ' + money(q.securityDeposit) + ', held on your card shortly before the rental starts.</p>'
      else if (q.securityDepositNote) m += '<p class="rent-note">Security deposit: ' + esc(q.securityDepositNote) + '.</p>'
      if (q.recurring) m += '<p class="rent-note"><strong>' + esc(q.recurring.label) + '</strong>, billed monthly.</p>'
      if (q.afterReturnCharges && q.afterReturnCharges.length) m += '<p class="rent-note">Billed after return if they apply: ' + q.afterReturnCharges.map(function (a) { return esc(a.label) }).join('; ') + '.</p>'
      sign.querySelector('[data-bk-money]').innerHTML = m
      var T = P.terms || {}, t = ''
      if (T.cancellation) t += '<h3>Cancellation policy</h3><div class="rent-prose">' + T.cancellation + '</div>'
      if (T.fuel) t += '<h3>Fuel</h3><p>' + T.fuel + '</p>'
      if (T.runHours) t += '<h3>Run hours</h3><p>' + T.runHours + '</p>'
      sign.querySelector('[data-bk-terms]').innerHTML = t
      var delivered = radio(det, 'bk_delivery') === 'odp'
      sign.querySelector('[data-bk-same-wrap]').hidden = !delivered
      if (!delivered) sign.querySelector('[name="billingSame"]').checked = false
      syncBilling()
      sign.querySelector('[data-bk-submit]').textContent = approval ? 'Sign and send for approval' : 'Sign and pay the deposit'
      bk.querySelector('[data-bk-dot="pay"]').textContent = approval ? 'Review' : 'Deposit'
      sizeCanvas()
    }
    function syncBilling() { sign.querySelector('[data-bk-billing]').hidden = sign.querySelector('[name="billingSame"]').checked }
    sign.addEventListener('change', function (e) {
      if (e.target.name === 'billingSame') syncBilling()
      if (e.target.name === 'sigType') { var typed = radio(sign, 'sigType') === 'typed'; sign.querySelector('[data-bk-draw]').hidden = typed; sign.querySelector('[data-bk-typed]').hidden = !typed; if (!typed) sizeCanvas() }
    })
    sign.querySelector('[data-bk-back]').addEventListener('click', function () { sign.hidden = true; det.hidden = false; step('details') })

    // drawn signature: pointer strokes on a canvas, sent as a PNG data URL
    var cv = sign.querySelector('[data-bk-canvas]'), cx = cv.getContext('2d'), inked = false, drawing = false
    function sizeCanvas() {
      var w = cv.clientWidth || 520, r = window.devicePixelRatio || 1
      if (cv.width === Math.round(w * r)) return
      cv.width = Math.round(w * r); cv.height = Math.round(150 * r); cx.setTransform(r, 0, 0, r, 0, 0)
      cx.lineWidth = 2.2; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.strokeStyle = '#111'; inked = false
    }
    var pt = function (e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }
    cv.addEventListener('pointerdown', function (e) { sizeCanvas(); drawing = true; cv.setPointerCapture(e.pointerId); var p = pt(e); cx.beginPath(); cx.moveTo(p[0], p[1]); cx.lineTo(p[0] + .1, p[1] + .1); cx.stroke(); inked = true })
    cv.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pt(e); cx.lineTo(p[0], p[1]); cx.stroke() })
    var stop = function () { drawing = false }
    cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop)
    sign.querySelector('[data-bk-clear]').addEventListener('click', function () { cx.clearRect(0, 0, cv.width, cv.height); inked = false })
    function typedPng(text) {
      var c = d.createElement('canvas'); c.width = 600; c.height = 150; var x = c.getContext('2d')
      x.fillStyle = '#111'; x.font = 'italic 44px "Brush Script MT", "Segoe Script", cursive'; x.textBaseline = 'middle'; x.fillText(text, 20, 75, 560)
      return c.toDataURL('image/png')
    }

    // 4. Reservation: the CRM creates it and returns Stripe Checkout, or puts it in for approval
    sign.addEventListener('submit', function (e) {
      e.preventDefault(); err2.textContent = ''
      sign.querySelectorAll('.is-bad').forEach(function (x) { x.classList.remove('is-bad') })
      var bad = function (n, msg) { var el = n && sign.querySelector('[name="' + n + '"]'); if (el && el.closest('.rent-field')) el.closest('.rent-field').classList.add('is-bad'); err2.textContent = msg; if (el) el.focus() }
      if (!hold) return expired()
      if (!agreement) return bad(null, 'The agreement hasn\'t loaded yet. Please wait a moment or tap Try again above.')
      if (!val(sign, 'name')) return bad('name', 'Please add your full name.')
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val(sign, 'email'))) return bad('email', 'Please add a valid email. Your confirmation goes there.')
      if (!val(sign, 'phone')) return bad('phone', 'Please add a phone number for delivery day.')
      var same = sign.querySelector('[name="billingSame"]').checked
      if (!same && (!val(sign, 'billStreet') || !val(sign, 'billCity'))) return bad(val(sign, 'billStreet') ? 'billCity' : 'billStreet', 'Please add your billing address.')
      var typed = radio(sign, 'sigType') === 'typed', sig
      if (typed) { if (val(sign, 'typedSignature').length < 2) return bad('typedSignature', 'Type your full name to sign.'); sig = { type: 'typed', text: val(sign, 'typedSignature'), png: typedPng(val(sign, 'typedSignature')) } }
      else { if (!inked) return bad(null, 'Please sign in the box, or choose Type.'); sig = { type: 'drawn', png: cv.toDataURL('image/png') } }
      if (!sign.querySelector('[name="agree"]').checked) return bad(null, 'Please tick the box to agree to the rental agreement.')
      if (!sign.querySelector('[name="saveCard"]').checked) return bad(null, 'Please tick the box to save your card for the security deposit. It\'s needed to book online.')
      var b = bookingBody(), dAddr = b.deliveryAddress || {}
      var reqs = {}; det.querySelectorAll('[data-req]').forEach(function (i) { if (i.value.trim()) reqs[i.getAttribute('data-req')] = i.value.trim() })
      var payload = {
        holdId: hold.holdId, quoteToken: bq.quoteToken,
        customer: { name: val(sign, 'name'), company: val(sign, 'company'), email: val(sign, 'email'), phone: val(sign, 'phone'), billingAddress: same ? dAddr : { street: val(sign, 'billStreet'), city: val(sign, 'billCity'), postalCode: val(sign, 'billPostal') } },
        delivery: { method: b.transport.delivery === 'odp' ? 'delivery' : 'pickup', address: dAddr, preferredWindow: val(det, 'preferredWindow') || 'anytime', instructions: val(det, 'instructions') },
        protection: b.protection && b.protection.choice === 'own_insurance' ? { choice: 'own_insurance', coiUploadId: coiId } : b.protection,
        requirements: reqs,
        agreement: { templateId: agreement.templateId, version: agreement.version, signerName: val(sign, 'name'), signature: sig, agreedAt: new Date().toISOString(), consentText: sign.querySelector('[data-bk-consent]').textContent.trim() },
        paymentConsent: { saveCardForSecurityDeposit: true, text: sign.querySelector('[data-bk-paytext]').textContent.trim() },
        marketingConsent: sign.querySelector('[name="marketingConsent"]').checked,
        attribution: attribution(),
      }
      var btn = sign.querySelector('[data-bk-submit]'), label = btn.textContent; btn.disabled = true; btn.textContent = 'Sending...'
      post('/api/rentals/reservations', payload, resKey).then(function (x) {
        btn.disabled = false; btn.textContent = label
        if (x.ok) return reserved(x.j)
        var er = x.j && x.j.error || {}
        if (er.code === 'hold_used') { finish('<h2>This booking was already sent</h2><p>We already have a booking for this hold. Check your email for the next step.' + CALL + '</p>'); hold = null; return }
        resKey = uuid() // anything else needs a new attempt
        if (er.code === 'price_changed' && er.quote) { bq = er.quote; showSign(); err2.textContent = 'The price changed. Please review the new total above and sign again.'; return }
        if (er.code === 'quote_expired') { requoteBooking().then(function () { if (bq) { showSign(); err2.textContent = 'Your price was refreshed. Please review it and sign again.' } }); return }
        if (er.code === 'hold_expired') return expired()
        if (er.code === 'not_available') { finish('<h2>Those dates were just taken</h2><p>Nothing was charged.' + (er.nextAvailable ? ' Next available: ' + esc(nice(String(er.nextAvailable).slice(0, 10))) + '.' : '') + '</p><button type="button" class="btn btn-primary mt-5" data-bk-restart>Pick other dates</button>'); hold = null; return }
        if (er.code === 'booking_disabled' || er.code === 'booking_closed') { finish('<h2>Online booking is paused</h2><p>Request a quote and we\'ll confirm your dates.' + CALL + '</p>'); return }
        if (er.code === 'validation_failed') { var f = (er.fields || []).join(' '); err2.textContent = /signature/.test(f) ? 'Please sign again.' : /email/.test(f) ? 'Please check your email.' : /phone/.test(f) ? 'Please check your phone number.' : /coi/i.test(f) ? 'Please upload your certificate again.' : /address/.test(f) ? 'Please check the address.' : /agreement/.test(f) ? 'The agreement was updated. Close this and start again to see the new version.' : 'Please check your details.'; return }
        err2.innerHTML = x.status === 429 ? 'Too many tries in a row. Wait a minute and try again.' : 'We couldn\'t reach our booking system. Your dates stay held while the timer runs. Try again.' + CALL
      }).catch(function () { btn.disabled = false; btn.textContent = label; err2.innerHTML = 'We couldn\'t reach our booking system. Your dates stay held while the timer runs. Try again.' + CALL })
    })
    function finish(html) {
      clearInterval(tick); timerEl.textContent = ''
      det.hidden = true; sign.hidden = true; done.hidden = false; done.innerHTML = html
      var rs = done.querySelector('[data-bk-restart]'); if (rs) rs.addEventListener('click', function () { closeDialog(); reloadCal(); requote() })
    }
    function reserved(r) {
      hold = null // the CRM owns it now: never released from here
      ev('rental_agreement_signed', { item_id: P.slug })
      if (r.status === 'awaiting_payment' && r.payment && r.payment.checkoutUrl) {
        try { sessionStorage.setItem('odp_rent_bk', JSON.stringify({ ref: r.reference, slug: P.slug, name: P.name, path: location.pathname, value: bq.subtotal })) } catch (e) {}
        redirecting = true; clearInterval(tick)
        timerEl.textContent = ''; det.hidden = true; sign.hidden = true; done.hidden = false
        done.innerHTML = '<h2>Taking you to secure payment...</h2><p>Reference ' + esc(r.reference) + '. If nothing happens, <a class="underline" href="' + esc(r.payment.checkoutUrl) + '">continue to payment</a>.</p>'
        location.href = r.payment.checkoutUrl
        return
      }
      if (r.status === 'awaiting_approval') return finish('<h2>Request received, we\'ll confirm within one business day</h2><p>Reference ' + esc(r.reference) + '. Your dates are held while our office reviews your booking. We\'ll email you a secure payment link once it\'s approved.</p><button type="button" class="btn btn-dark mt-5" data-bk-close>Done</button>')
      finish('<h2>Booking received</h2><p>Reference ' + esc(r.reference) + '. We\'ll email you the next step.' + CALL + '</p><button type="button" class="btn btn-dark mt-5" data-bk-close>Done</button>')
    }
    done.addEventListener('click', function (e) { if (e.target.closest('[data-bk-close]')) closeDialog() })

    // backing out releases the hold right away
    function release(beacon) {
      if (!hold || redirecting) return
      var id = hold.holdId; hold = null; clearInterval(tick)
      if (beacon && navigator.sendBeacon) navigator.sendBeacon('/api/rentals/holds/' + encodeURIComponent(id) + '/release', '')
      else fetch('/api/rentals/holds/' + encodeURIComponent(id), { method: 'DELETE', keepalive: true }).catch(function () {})
    }
    function closeDialog() { release(false); if (bk.open) { if (bk.close) bk.close(); else bk.removeAttribute('open') } syncReserve() }
    bk.querySelector('[data-bk-cancel]').addEventListener('click', closeDialog)
    bk.addEventListener('cancel', function (e) { e.preventDefault(); closeDialog() })
    window.addEventListener('pagehide', function () { release(true) })
  })()
})()
