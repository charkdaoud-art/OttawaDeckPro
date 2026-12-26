/* Ottawa Deck Pro: progressive enhancement only. Every page works without this file. */
(function () {
  var d = document, root = d.documentElement
  root.classList.add('js')
  // winter price lock lines carry data-until (ISO date): hidden from that moment on (March 1, 2027, Toronto)
  d.querySelectorAll('[data-until]').forEach(function (el) { if (Date.now() >= Date.parse(el.getAttribute('data-until'))) el.hidden = true })
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches

  // header: solid after scrolling past the hero; mobile estimate bar after the first screen
  var header = d.querySelector('[data-header]'), bar = d.querySelector('[data-mobile-bar]')
  function onScroll() {
    var y = window.scrollY
    if (header) header.classList.toggle('is-solid', y > 40)
    if (bar) bar.classList.toggle('show', y > window.innerHeight * 0.6)
  }
  onScroll(); addEventListener('scroll', onScroll, { passive: true })

  // mobile menu
  var menu = d.querySelector('[data-menu]'), openBtn = d.querySelector('[data-menu-open]')
  function setMenu(open) {
    if (!menu) return
    menu.hidden = !open; openBtn && openBtn.setAttribute('aria-expanded', String(open))
    d.body.style.overflow = open ? 'hidden' : ''
    if (open) { var f = menu.querySelector('button, a'); f && f.focus() } else openBtn && openBtn.focus()
  }
  openBtn && openBtn.addEventListener('click', function () { setMenu(true) })
  d.querySelectorAll('[data-menu-close]').forEach(function (b) { b.addEventListener('click', function () { setMenu(false) }) })
  if (menu) menu.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a[href^="#"]')) setMenu(false) }) // in-page links (homepage estimate) close the menu
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu && !menu.hidden) setMenu(false) })

  // reveal on scroll
  var els = d.querySelectorAll('.reveal')
  if (reduce || !('IntersectionObserver' in window)) els.forEach(function (e) { e.classList.add('in') })
  else {
    var io = new IntersectionObserver(function (entries) { entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target) } }) }, { rootMargin: '0px 0px -8% 0px' })
    els.forEach(function (e) { io.observe(e) })
  }

  // before / after sliders
  d.querySelectorAll('[data-ba]').forEach(function (el) {
    var r = el.querySelector('input[type=range]')
    r && r.addEventListener('input', function () { el.style.setProperty('--pos', r.value + '%') })
  })

  // gallery filters + lightbox with keyboard and swipe
  var grid = d.querySelector('[data-gallery]')
  if (grid) {
    var items = Array.prototype.slice.call(grid.querySelectorAll('.m-item'))
    d.querySelectorAll('[data-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter')
        d.querySelectorAll('[data-filter]').forEach(function (b) { var on = b === btn; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)) })
        items.forEach(function (it) { it.classList.toggle('hide', f !== 'all' && it.getAttribute('data-cats').split(' ').indexOf(f) < 0) })
      })
    })
    var lb = d.querySelector('[data-lightbox]'), img = lb.querySelector('[data-lb-img]'), cap = lb.querySelector('[data-lb-cap]'), cur = 0, last = null
    function visible() { return items.filter(function (i) { return !i.classList.contains('hide') }) }
    function show(i) { var v = visible(); cur = (i + v.length) % v.length; var it = v[cur]; img.src = it.getAttribute('data-full'); img.alt = it.getAttribute('data-alt'); cap.textContent = it.getAttribute('data-alt') }
    function open(it) { last = it; lb.hidden = false; d.body.style.overflow = 'hidden'; show(visible().indexOf(it)); lb.querySelector('[data-lb-close]').focus() }
    function close() { lb.hidden = true; d.body.style.overflow = ''; last && last.focus() }
    items.forEach(function (it) { it.addEventListener('click', function () { open(it) }) })
    lb.querySelector('[data-lb-close]').addEventListener('click', close)
    lb.querySelector('[data-lb-prev]').addEventListener('click', function () { show(cur - 1) })
    lb.querySelector('[data-lb-next]').addEventListener('click', function () { show(cur + 1) })
    lb.addEventListener('click', function (e) { if (e.target === lb) close() })
    addEventListener('keydown', function (e) { if (lb.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1) })
    var sx = null
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX }, { passive: true })
    lb.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1)); sx = null })
  }


  /* ===== 2026 upgrade ===== */
  // animated stats: count up numbers inside [data-count] once visible
  if (!reduce && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) { es.forEach(function (en) {
      if (!en.isIntersecting) return; cio.unobserve(en.target)
      var el = en.target, txt = el.getAttribute('data-count'), m = txt.match(/[\d,.]+/); if (!m) return
      var target = parseFloat(m[0].replace(/,/g, '')), pre = txt.slice(0, m.index), post = txt.slice(m.index + m[0].length), t0 = performance.now(), dur = 1400, comma = m[0].indexOf(',') >= 0
      ;(function tick(t) { var k = Math.min(1, (t - t0) / dur), v = Math.round(target * (1 - Math.pow(1 - k, 3))); el.textContent = pre + (comma ? v.toLocaleString('en-CA') : v) + post; if (k < 1) requestAnimationFrame(tick) })(t0)
    }) }, { threshold: 0.6 })
    d.querySelectorAll('[data-count]').forEach(function (e) { cio.observe(e) })
  }
  // subtle parallax on large architectural images
  var px = d.querySelectorAll('[data-parallax]')
  if (px.length && !reduce) {
    var ticking = false
    addEventListener('scroll', function () { if (ticking) return; ticking = true; requestAnimationFrame(function () { px.forEach(function (el) { var r = el.parentElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; el.style.transform = 'translate3d(0,' + (r.top * -0.12).toFixed(1) + 'px,0) scale(1.12)' }); ticking = false }) }, { passive: true })
  }
  // commercial split: animate residential → multi-unit when in view
  d.querySelectorAll('[data-split]').forEach(function (el) {
    if (reduce || !('IntersectionObserver' in window)) return
    var on = false, timer
    new IntersectionObserver(function (es) { es.forEach(function (en) {
      clearInterval(timer); if (!en.isIntersecting) return
      timer = setInterval(function () { on = !on; el.style.setProperty('--split', on ? '8%' : '92%') }, 3200); el.style.setProperty('--split', '92%')
    }) }, { threshold: 0.4 }).observe(el)
  })
  // reels: drag to scroll on desktop + custom "Drag" cursor
  d.querySelectorAll('[data-reels]').forEach(function (track) {
    var down = false, sx = 0, sl = 0, moved = false
    var cur = d.createElement('div'); cur.className = 'cursor-drag'; cur.textContent = 'DRAG'; d.body.appendChild(cur)
    var fine = matchMedia('(pointer: fine)').matches
    track.addEventListener('mouseenter', function () { if (fine && !reduce) cur.classList.add('on') })
    track.addEventListener('mouseleave', function () { cur.classList.remove('on'); down = false })
    track.addEventListener('mousemove', function (e) { cur.style.left = e.clientX + 'px'; cur.style.top = e.clientY + 'px'; if (!down) return; var dx = e.pageX - sx; if (Math.abs(dx) > 4) moved = true; track.scrollLeft = sl - dx })
    track.addEventListener('mousedown', function (e) { down = true; moved = false; sx = e.pageX; sl = track.scrollLeft; track.style.scrollSnapType = 'none' })
    addEventListener('mouseup', function () { down = false; track.style.scrollSnapType = '' })
    track.addEventListener('click', function (e) { if (moved) { e.preventDefault(); moved = false } }, true)
  })
  // map: filters + floating project card
  var map = d.querySelector('[data-map]')
  if (map) {
    var card = map.querySelector('[data-map-card]'), q = function (s) { return card.querySelector(s) }
    map.querySelectorAll('[data-marker]').forEach(function (m) {
      m.addEventListener('click', function () {
        q('[data-mc-title]').textContent = m.dataset.title; q('[data-mc-desc]').textContent = m.dataset.desc; q('[data-mc-area]').textContent = m.dataset.area + (m.dataset.type === 'review' ? ' · Client review' : '')
        var im = q('[data-mc-img]'); if (m.dataset.img) { im.src = m.dataset.img; im.hidden = false } else im.hidden = true
        var a = q('[data-mc-link]'); if (m.dataset.link) { a.href = m.dataset.link; a.textContent = m.dataset.type === 'review' ? 'Read the review' : 'View project'; a.hidden = false } else a.hidden = true
        card.hidden = false
      })
    })
    q('[data-map-close]').addEventListener('click', function () { card.hidden = true })
    d.querySelectorAll('[data-map-filter]').forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.dataset.mapFilter, shown = 0
        d.querySelectorAll('[data-map-filter]').forEach(function (x) { var on = x === b; x.classList.toggle('chip-on', on); x.setAttribute('aria-pressed', on) })
        map.querySelectorAll('[data-marker]').forEach(function (m) { var ok = f === 'all' || m.dataset.cats.split(' ').indexOf(f) >= 0; m.classList.toggle('dim', !ok); if (ok) shown++ })
        var empty = d.querySelector('[data-map-empty]'); if (empty) empty.hidden = shown > 0; card.hidden = true
      })
    })
  }
  // before/after category tabs
  var baTabs = d.querySelectorAll('[data-ba-tab]')
  baTabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var c = t.dataset.baTab, n = 0
      baTabs.forEach(function (x) { var on = x === t; x.classList.toggle('is-on', on); x.setAttribute('aria-selected', on) })
      d.querySelectorAll('[data-ba-cat]').forEach(function (it) { var ok = it.dataset.baCat === c; it.hidden = !ok; if (ok) n++ })
      var e = d.querySelector('[data-ba-empty]'); if (e) e.classList.toggle('hidden', n > 0)
    })
  })
  // lead path tabs
  // tabs switch only their own form section (a page can hold several estimate sections); setLead(k) with no scope switches all
  function setLead(k, scope) {
    var root = scope || d
    root.querySelectorAll('[data-lead-tab]').forEach(function (x) { var on = x.dataset.leadTab === k; x.classList.toggle('on', on); x.setAttribute('aria-selected', on) })
    root.querySelectorAll('[data-lead-panel]').forEach(function (p) { p.hidden = p.dataset.leadPanel !== k })
  }
  d.querySelectorAll('[data-lead-tab]').forEach(function (t) { t.addEventListener('click', function () { setLead(t.dataset.leadTab, t.closest('[data-lead-section]')) }) })
  // project wizard: select → options → inspiration → estimate (selections carried into the form; no prices)
  var wz = d.querySelector('[data-wizard]')
  if (wz) {
    var type = null, step = 1
    function go(n) { step = n; wz.querySelectorAll('[data-step]').forEach(function (s) { s.hidden = +s.dataset.step !== n }); wz.querySelectorAll('[data-step-dot]').forEach(function (s) { s.classList.toggle('on', +s.dataset.stepDot <= n) }) }
    function picks() { var out = []; wz.querySelectorAll('[data-wiz-opts="' + type + '"] fieldset').forEach(function (f) { var c = f.querySelector('input:checked'); if (c) out.push(f.querySelector('legend').textContent + ': ' + c.value) }); return out }
    wz.querySelectorAll('[data-wiz-type]').forEach(function (b) { b.addEventListener('click', function () {
      type = b.dataset.wizType; wz.querySelectorAll('[data-wiz-type]').forEach(function (x) { x.classList.toggle('on', x === b) })
      wz.querySelectorAll('[data-wiz-opts]').forEach(function (o) { o.hidden = o.dataset.wizOpts !== type }); go(2)
    }) })
    wz.querySelectorAll('[data-wiz-back]').forEach(function (b) { b.addEventListener('click', function () { go(step - 1) }) })
    wz.querySelectorAll('[data-wiz-next]').forEach(function (b) { b.addEventListener('click', function () {
      if (step === 2) {
        var mat = (picks().find(function (p) { return /^Material/.test(p) }) || '').toLowerCase(), want = type === 'residential' ? (/cedar|pressure/.test(mat) ? 'wood' : /composite|pvc/.test(mat) ? 'composite' : '') : ''
        var pool = Array.prototype.slice.call(wz.querySelectorAll('[data-insp-pool] span')).filter(function (s) { return s.dataset.k.split(' ')[0] === type && (!want || s.dataset.k.indexOf(want) >= 0 || type !== 'residential') })
        if (!pool.length) pool = Array.prototype.slice.call(wz.querySelectorAll('[data-insp-pool] span')).filter(function (s) { return s.dataset.k.split(' ')[0] === type })
        wz.querySelector('[data-wiz-insp]').innerHTML = !pool.length ? '<div class="md:col-span-3 rounded-2xl bg-ivory p-8 text-[16px] leading-relaxed text-graphite/70">We\u2019ll walk you through relevant ' + (type === 'wellness' ? 'sauna and cold-plunge' : 'multi-unit') + ' work during your consultation. Continue to send us your selections.</div>' : pool.slice(0, 6).map(function (s) { return '<figure class="media relative aspect-[4/3] overflow-hidden rounded-2xl"><img src="' + s.dataset.src + '" alt="' + s.dataset.alt.replace(/"/g, '&quot;') + '" class="h-full w-full object-cover" loading="lazy">' + '' + '</figure>' }).join('')
        go(3)
      } else if (step === 3) {
        var label = { residential: 'Luxury Residential Deck', commercial: 'Commercial / Multi-Unit Project', wellness: 'Outdoor Wellness' }[type], list = picks()
        wz.querySelector('[data-wiz-summary]').innerHTML = '<b>' + label + '</b><br>' + (list.length ? list.join('<br>') : 'No options selected')
        var summary = label + (list.length ? ' | ' + list.join(' | ') : '')
        d.querySelectorAll('[data-lead-panel="' + type + '"] [data-selections]').forEach(function (i) { i.value = summary })
        var msg = d.querySelector('[data-lead-panel="' + type + '"] textarea'); if (msg && !msg.value) msg.value = 'Selections: ' + summary
        setLead(type); go(4)
      }
    }) })
  }

  // estimate form v2: choice tiles drive hidden selects, live progress, photo dropzone
  d.querySelectorAll('form.ef').forEach(function (form) {
    var req = function () { return [].slice.call(form.querySelectorAll('[required]')) }
    var bar = form.querySelector('[data-ef-bar]'), label = form.querySelector('[data-ef-label]')
    var valid = function (i) { var v = (i.value || '').trim(); if (!v) return false; if (i.type === 'email') return /^\S+@\S+\.\S+$/.test(v); if (i.type === 'tel') return v.replace(/\D/g, '').length >= 10; return true }
    var update = function () {
      var r = req(), n = r.filter(valid).length, pct = Math.max(4, Math.round(n / r.length * 100))
      if (bar) bar.style.width = pct + '%'
      if (label) { var done = n === r.length; label.classList.toggle('done', done); label.textContent = done ? 'Ready to send \u2713 Add details below for a sharper quote' : (n === 0 ? 'Step 1 of 2 \u00b7 Your project' : n + ' of ' + r.length + ' complete') }
    }
    form.querySelectorAll('[data-ef-choice]').forEach(function (grp) {
      var sel = grp.parentNode.querySelector('select')
      grp.addEventListener('click', function (e) {
        var b = e.target.closest('[data-value]'); if (!b) return
        grp.querySelectorAll('[data-value]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on ? 'true' : 'false') })
        sel.value = b.getAttribute('data-value'); sel.dispatchEvent(new Event('change', { bubbles: true }))
        var f = grp.closest('.field'); f.classList.remove('invalid'); var er = f.querySelector('.err'); if (er) er.textContent = ''
      })
      grp.addEventListener('keydown', function (e) { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; var bs = [].slice.call(grp.querySelectorAll('[data-value]')), i = bs.indexOf(d.activeElement); if (i < 0) return; e.preventDefault(); bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length].focus() })
    })
    form.addEventListener('input', function (e) { var f = e.target.closest && e.target.closest('.field'); if (f && f.classList.contains('invalid') && valid(e.target)) { f.classList.remove('invalid'); var er = f.querySelector('.err'); if (er) er.textContent = '' } update() })
    form.addEventListener('change', update)
    var drop = form.querySelector('[data-ef-drop]')
    if (drop) {
      var fin = drop.querySelector('input[type=file]'), txt = drop.querySelector('[data-ef-drop-text]'), orig = txt.textContent
      ;['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.add('drag') }) })
      ;['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove('drag') }) })
      fin.addEventListener('change', function () { var n = fin.files.length; drop.classList.toggle('has', n > 0); txt.textContent = n ? n + (n === 1 ? ' file' : ' files') + ' added \u2713' : orig })
    }
    update()
  })

  // marketing attribution: first touch and most recent touch kept separately in this browser only (no personal data).
  // Sent with an inquiry so the office can see which page and campaign brought the lead. Never sent to analytics.
  var ATTR_KEY = 'odp_attr_v1', CLICK = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'fbclid']
  var attr = (function () {
    var st = {}; try { st = JSON.parse(localStorage.getItem(ATTR_KEY) || '{}') || {} } catch (e) {}
    var q = new URLSearchParams(location.search), touch = { at: new Date().toISOString(), landing: location.pathname }, hasParams = false
    CLICK.forEach(function (k) { var v = q.get(k); if (v) { touch[k] = v.slice(0, 150); hasParams = true } })
    var ref = ''; try { var r = new URL(d.referrer); if (r.host && r.host !== location.host) ref = r.origin + r.pathname } catch (e) {}
    if (ref) touch.referrer = ref.slice(0, 200)
    var stale = st.first && (Date.now() - new Date(st.first.at).getTime() > 180 * 864e5) // first touch kept for 180 days
    if (!st.first || stale) st.first = touch
    if (!st.last || hasParams || ref) st.last = touch // a new campaign click or outside referral is a new "most recent" visit; inside navigation is not
    try { localStorage.setItem(ATTR_KEY, JSON.stringify(st)) } catch (e) {}
    return st
  })()
  function attribution(form) {
    var out = { category: form.getAttribute('data-form'), submit_page: location.pathname, submitted_at: new Date().toISOString() }
    ;['first', 'last'].forEach(function (w) { var t = attr[w] || {}; Object.keys(t).forEach(function (k) { out[w + '_' + k] = t[k] }) })
    try { var c = JSON.parse(sessionStorage.getItem('odp_calc') || 'null'); if (c && c.price) { out.calculator_used = c.used ? 'yes, sent from the calculator' : 'yes'; out.calculator_page = c.page; out.calculator_selections = c.selections; out.calculator_price = c.price } } catch (e) {}
    return out
  }
  // "Other" reveals an optional text box
  d.querySelectorAll('form[data-form]').forEach(function (form) {
    var src = form.querySelector('select[name="lead_source"]'), other = form.querySelector('[data-source-other]')
    src && other && src.addEventListener('change', function () { other.hidden = src.value !== 'Other'; if (other.hidden) { var i = other.querySelector('input'); if (i) i.value = '' } })
  })
  var consultFor = function (form) { var a = (form.getAttribute('data-consult-applies') || '').split('|'), s = form.querySelector('select[name="service"]'); return form.getAttribute('data-form') === 'residential' && !!s && a.indexOf(s.value) >= 0 }

  // forms: validation, honeypot, confirmation. FORM_ENDPOINT is set at deploy time; without it nothing is sent.
  var ENDPOINT = window.ODP_FORM_ENDPOINT || ''
  d.querySelectorAll('form[data-form]').forEach(function (form) {
    var status = form.querySelector('.form-status')
    form.addEventListener('submit', function (e) {
      e.preventDefault()
      var ok = true
      form.querySelectorAll('[required]').forEach(function (inp) {
        var field = inp.closest('.field'), err = field && field.querySelector('.err'), v = (inp.value || '').trim(), msg = ''
        if (!v) msg = 'Required'
        else if (inp.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) msg = 'Enter a valid email'
        else if (inp.type === 'tel' && v.replace(/\D/g, '').length < 10) msg = 'Enter a 10-digit phone number'
        if (field) field.classList.toggle('invalid', !!msg)
        if (err) err.textContent = msg
        if (msg) ok = false
      })
      if (!ok) { var bad = form.querySelector('.field.invalid'); if (bad) { bad.scrollIntoView({ behavior: 'smooth', block: 'center' }); var fi = bad.querySelector('input:not(.ef-native), select:not(.ef-native), [data-value]'); fi && setTimeout(function () { fi.focus({ preventScroll: true }) }, 350) } return }
      if (form.company_website && form.company_website.value) return // spam
      var data = new FormData(form); data.append('page', location.pathname); data.append('form', form.getAttribute('data-form')); data.append('_subject', 'New estimate request from ottawadeckpro.ca')
      try { data.append('attribution', JSON.stringify(attribution(form))) } catch (e) {}
      var consult = consultFor(form)
      var done = function (sent, preview) {
        var first = ((form.name && form.name.value) || '').trim().split(' ')[0].replace(/[<>&"]/g, '')
        form.innerHTML = '<div class="ef-done"><div class="ef-done-check"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></div><p class="mt-6 font-display text-[30px] font-extrabold tracking-tight">' + (sent ? 'Thank you' + (first ? ', ' + first : '') + '!' : 'Your request is ready.') + '</p><p class="mx-auto mt-3 max-w-sm text-[16px] leading-relaxed text-graphite/70">' +
          (!sent ? 'Something went wrong.' : consult ? 'Your project request has been received! A member of our team will be in touch within 24 hours to discuss your vision, answer your questions and help you set a preliminary project budget.' : 'Thanks for sending your quote request. A team member will be in touch within 24 hours.') + '</p>' +
          (consult ? '<p class="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-graphite/60">We\'ll guide you through the next steps and help bring your outdoor space to life.</p>' : '') +
          (sent ? '<div class="ef-spam"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg><p><b>We just emailed you a confirmation.</b> Not in your inbox? Check your spam or junk folder and mark it <b>Not junk</b> so you get our future emails.</p></div>' : '') +
          '<a href="/gallery" class="btn btn-dark mt-6">See our recent projects</a>' + (preview ? '<p class="mt-4 text-[12px] text-graphite/45">Preview site: nothing was sent.</p>' : '') + '</div>'
        form.scrollIntoView({ behavior: 'smooth', block: 'center' })
        if (sent && !preview && window.gtag) gtag('event', 'generate_lead', { form_name: form.getAttribute('data-form') })
        if (sent && !preview && window.fbq) fbq('track', 'Lead')
      }
      if (!ENDPOINT) return done(true, true) // preview build: show the real confirmation, send nothing
      status.textContent = 'Sending…'
      // drop empty file inputs; if the form service refuses attachments, resend the details without them
      var hasFiles = false
      ;['photos', 'documents'].forEach(function (k) { var fs = data.getAll(k).filter(function (f) { return f && f.size }); data.delete(k); fs.forEach(function (f) { data.append(k, f); hasFiles = true }) })
      var post = function (body) { return fetch(ENDPOINT, { method: 'POST', body: body, headers: { Accept: 'application/json' } }) }
      var fail = function () { status.textContent = 'Something went wrong. Please call 613-639-1744 or email hello@ottawadeckpro.ca.' }
      post(data).then(function (r) {
        if (r.ok) return done(true)
        if (!hasFiles) return fail()
        var lite = new FormData(); data.forEach(function (v, k) { if (k !== 'photos' && k !== 'documents') lite.append(k, v) })
        lite.append('attachments', 'Customer attached files that could not be uploaded. Ask them to email photos to hello@ottawadeckpro.ca.')
        return post(lite).then(function (r2) { r2.ok ? done(true) : fail() })
      }).catch(fail)
    })
  })

  // phone-click tracking (one event per click)
  d.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="tel:"]'); if (a && window.gtag) gtag('event', 'phone_click', { link_url: a.href }) })
})()

/* FAQ library search */
;(() => {
  const lib = document.querySelector('[data-faq-lib]'); if (!lib) return
  const input = lib.querySelector('[data-faq-search]'), empty = lib.querySelector('[data-faq-empty]')
  const items = [...lib.querySelectorAll('[data-faq-q]')], groups = [...lib.querySelectorAll('[data-faq-group]')]
  input.addEventListener('input', () => {
    const t = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
    items.forEach((d) => { const hit = t.every((w) => d.dataset.faqQ.includes(w)); d.hidden = !hit; if (t.length && hit) d.open = false })
    groups.forEach((g) => { g.hidden = !g.querySelector('[data-faq-q]:not([hidden])') })
    empty.classList.toggle('hidden', items.some((d) => !d.hidden))
  })
  if (location.hash) { const d = document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') d.open = true }
})()

/* Wellness: load the live configurator into the hero on desktop only (saves mobile data) */
;(() => {
  const f = document.querySelector('[data-cfg-src]'); if (!f) return
  const load = () => { if (!f.src && window.matchMedia('(min-width:1024px)').matches) f.src = f.dataset.cfgSrc }
  load(); window.addEventListener('resize', load, { passive: true })
})()

/* drag-to-scroll photo bands (mouse); touch scrolls natively */
;(() => {
  document.querySelectorAll('.photo-band, .rv-row, .svc-row, .fit-row, .crew-row').forEach((el) => {
    let down = false, x0 = 0, s0 = 0, moved = false
    el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; x0 = e.clientX; s0 = el.scrollLeft; el.style.scrollSnapType = 'none' })
    window.addEventListener('pointermove', (e) => { if (!down) return; const d = e.clientX - x0; if (Math.abs(d) > 4) moved = true; el.scrollLeft = s0 - d })
    window.addEventListener('pointerup', () => { if (!down) return; down = false; el.style.scrollSnapType = '' })
    el.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false } }, true)
    el.addEventListener('dragstart', (e) => e.preventDefault())
  })
})()

/* review collage: tap the client video to play the full testimonial with sound */
;(() => {
  document.querySelectorAll('[data-rv-video]').forEach((fig) => {
    const v = fig.querySelector('video'), b = fig.querySelector('[data-rv-play]')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { v.removeAttribute('autoplay'); v.pause() }
    b.addEventListener('click', () => { v.src = v.dataset.full; v.muted = false; v.loop = false; v.controls = true; fig.classList.add('playing'); fig.closest('[data-drag]') && fig.closest('[data-drag]').classList.remove('cursor-drag'); v.play() })
  })
})()

/* silent videos play by themselves while on screen and pause when scrolled away (owner, Dec 18 2026) */
;(() => {
  const vids = document.querySelectorAll('video[data-inview-play]')
  if (!vids.length) return
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (still || !('IntersectionObserver' in window)) { vids.forEach((v) => { v.preload = 'metadata' }); return }
  const io = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) { v.preload = 'auto'; const p = v.play(); if (p && p.catch) p.catch(() => {}) } else v.pause() }), { threshold: 0.4 })
  vids.forEach((v) => io.observe(v))
})()

/* review collage: expand long reviews, show all */
;(() => {
  document.querySelectorAll('[data-rv-quote]').forEach((q) => q.addEventListener('click', () => q.classList.toggle('open')))
  // /reviews: filter review cards by project type
  document.querySelectorAll('[data-rvp-filter]').forEach((bar) => {
    const sec = bar.nextElementSibling && bar.nextElementSibling.matches('[data-rv]') ? bar.nextElementSibling : document.querySelector('[data-rv]')
    if (!sec) return
    bar.querySelectorAll('[data-rvp-tag]').forEach((chip) => chip.addEventListener('click', () => {
      const tag = chip.getAttribute('data-rvp-tag')
      bar.querySelectorAll('[data-rvp-tag]').forEach((c) => { c.classList.toggle('on', c === chip); c.setAttribute('aria-pressed', c === chip ? 'true' : 'false') })
      sec.classList.add('rv-all'); sec.classList.toggle('rvp-filtered', !!tag)
      sec.querySelectorAll('.rv-text').forEach((t) => { t.classList.add('in'); t.classList.toggle('rvp-hide', !!tag && !(t.getAttribute('data-rv-tags') || '').split(' ').includes(tag)) })
    }))
  })
  document.querySelectorAll('[data-rv-more]').forEach((b) => b.addEventListener('click', () => { const s = b.closest('[data-rv]'); s.classList.add('rv-all'); b.parentElement.remove() }))
})()

/* Start each page at the top, even when the preview frame keeps the previous scroll position */
;(() => { if (!location.hash) addEventListener('load', () => { try { document.documentElement.scrollIntoView({ block: 'start' }) } catch (e) {} }) })()

// email list offer: one-time popup for new visitors + list signup forms
;(function () {
  var d = document, KEY = 'odp_offer_v1', LIST = window.ODP_LIST_ENDPOINT || ''
  var store = { get: function () { try { return localStorage.getItem(KEY) } catch (e) { return '1' } }, set: function (v) { try { localStorage.setItem(KEY, v) } catch (e) {} } }
  var pop = d.querySelector('[data-offer-pop]'), last = null
  function open() {
    if (!pop || store.get() || /\/contacts/.test(location.pathname)) return
    store.set('seen'); last = d.activeElement; pop.hidden = false
    var f = pop.querySelector('input[type=email]'); f && setTimeout(function () { f.focus() }, 60)
    if (window.gtag) gtag('event', 'view_promotion', { promotion_name: 'offer_2500' })
  }
  function close() { if (!pop) return; pop.hidden = true; last && last.focus && last.focus() }
  if (pop) {
    pop.querySelectorAll('[data-offer-close]').forEach(function (b) { b.addEventListener('click', close) })
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) close() })
    var fired = false, fire = function () { if (!fired) { fired = true; open() } }
    setTimeout(fire, 20000)
    addEventListener('scroll', function () { if (scrollY > (d.documentElement.scrollHeight - innerHeight) * 0.45) fire() }, { passive: true })
    d.addEventListener('mouseout', function (e) { if (!e.relatedTarget && e.clientY < 8) fire() })
  }
  d.querySelectorAll('form[data-list]').forEach(function (form) {
    var err = form.querySelector('.offer-err')
    form.addEventListener('submit', function (e) {
      e.preventDefault()
      var email = (form.email.value || '').trim()
      if (!/^\S+@\S+\.\S+$/.test(email)) { err.textContent = 'Enter a valid email address.'; form.email.focus(); return }
      if (!form.consent.checked) { err.textContent = 'Please tick the box to agree to receive our emails.'; return }
      if (form.company_website && form.company_website.value) return
      err.textContent = ''
      var done = function (sent) {
        if (sent) store.set('joined')
        form.innerHTML = '<div class="py-4"><p class="font-display text-[24px] font-bold">You&rsquo;re on the list.</p><p class="mt-1 text-[14px] opacity-70">' +
          (sent ? 'Your $2,500 offer is saved to your email. Mention it when you book your consultation.' + (Date.now() < Date.parse('2027-03-01T05:00:00Z') ? ' Sign by Feb 28, 2027 to also lock in 2026 pricing for a build starting by June 30, 2027.' : '') : 'Preview site: nothing was sent. On the live site this adds you to the Ottawa Deck Pro list.') + '</p></div>'
        if (sent && window.gtag) gtag('event', 'sign_up', { method: 'offer_2500', form_id: form.getAttribute('data-list') })
        if (sent && window.fbq) fbq('track', 'CompleteRegistration', { content_name: 'offer_2500' })
      }
      if (!LIST) return done(false)
      var data = new FormData(form); data.append('source', form.getAttribute('data-list')); data.append('_subject', 'New $2,500 offer signup'); data.append('page', location.pathname); data.append('consent_text', form.querySelector('label span').textContent); data.append('consent_at', new Date().toISOString())
      fetch(LIST, { method: 'POST', body: data, headers: { Accept: 'application/json' } }).then(function (r) { if (r.ok) return done(true); return r.json().catch(function () { return {} }).then(function (j) { store.set('seen'); err.textContent = j.error || 'Something went wrong. Please try again.' }) }).catch(function () { err.textContent = 'Something went wrong. Please try again.' })
    })
  })
})()

// deck pricing calculator: one script for every instance (/decks, homepage, residential deck SEO pages)
// analytics: deck_calculator_view / _start / _complete / _inquiry_click are behaviour events only, never lead conversions
;(function () {
  var d = document
  var ev = function (name, p) { if (window.gtag) gtag('event', name, p || {}) }
  d.querySelectorAll('[data-calc]').forEach(function (root) {
    var cfg = JSON.parse(root.getAttribute('data-calc'))
    var $ = function (s) { return root.querySelector(s) }
    var L = $('[data-calc-l]'), W = $('[data-calc-w]'), S = $('[data-calc-slider]'), LF = $('[data-calc-lf]'), lfWrap = $('[data-calc-lf-wrap]')
    var lfTouched = false, started = false, completed = false, touched = {}, doneTimer
    var pick = function (g, list) { var el = root.querySelector('input[data-calc-group="' + g + '"]:checked'); return list.filter(function (o) { return o.id === (el && el.value) })[0] || list[0] }
    var money = function (n) { n = Math.round(n / 100) * 100; return '$' + n.toLocaleString('en-CA') }
    var clamp = function (v, a, b) { v = parseFloat(v) || 0; return Math.max(a, Math.min(b, v)) }
    var page = location.pathname
    var state = '', snap = {}
    function calc(from) {
      var l = clamp(L.value, 4, 80), w = clamp(W.value, 4, 60)
      if (from === 'slider') { var a = clamp(S.value, 60, 1200), ratio = l / w; w = Math.max(4, Math.round(Math.sqrt(a / ratio))); l = Math.max(4, Math.round(a / w)); L.value = l; W.value = w }
      var area = l * w; S.value = Math.min(1200, area)
      $('[data-calc-area]').textContent = area.toLocaleString('en-CA')
      if (!lfTouched) LF.value = Math.round(l + 2 * w)
      var m = pick('mat', cfg.materials), r = pick('rail', cfg.railings), st = pick('stairs', cfg.stairs)
      lfWrap.hidden = r.id === 'none'
      var lf = r.id === 'none' ? 0 : clamp(LF.value, 0, 400)
      var parts = [[m.label + ' deck · ' + area + ' sq ft', area * m.low, area * m.high], [r.label + ' railing' + (lf ? ' · ' + lf + ' ft' : ''), lf * r.low, lf * r.high], ['Stairs · ' + st.label.toLowerCase(), st.low, st.high]].filter(function (p) { return p[2] > 0 })
      var lo = parts.reduce(function (s, p) { return s + p[1] }, 0), hi = parts.reduce(function (s, p) { return s + p[2] }, 0)
      var plus = m.plus ? '+' : ''
      $('[data-calc-total]').textContent = money(lo) + ' to ' + money(hi) + plus
      var brk = $('[data-calc-break]'); if (brk) brk.innerHTML = parts.map(function (p) { return '<div><dt>' + p[0] + '</dt><dd>' + money(p[1]) + ' to ' + money(p[2]) + '</dd></div>' }).join('')
      var sel = l + ' x ' + w + ' ft (' + area + ' sq ft) ' + m.label + ' deck, ' + r.label.toLowerCase() + ' railing' + (lf ? ' (' + lf + ' ft)' : '') + ', stairs: ' + st.label.toLowerCase()
      var price = money(lo) + ' to ' + money(hi) + plus
      state = 'Calculator estimate: ' + sel + '. Range shown: ' + price + '.'
      snap = { l: l, w: w, area: area, material: m.label, railing: r.label, railingFt: lf, stairs: st.label, selections: sel, price: price, page: page }
    }
    // remember the visitor's calculator use for the inquiry form (no personal data)
    function remember() { try { sessionStorage.setItem('odp_calc', JSON.stringify(snap)) } catch (e) {} }
    function interacted(group) {
      if (!started) { started = true; ev('deck_calculator_start', { calculator_page: page }) }
      touched[group] = 1; remember()
      clearTimeout(doneTimer)
      if (!completed && Object.keys(touched).length >= 2) doneTimer = setTimeout(function () { if (completed) return; completed = true; ev('deck_calculator_complete', { calculator_page: page, material: snap.material, area_sqft: snap.area }) }, 1200)
    }
    L.addEventListener('input', function () { calc(); interacted('size') }); W.addEventListener('input', function () { calc(); interacted('size') })
    S.addEventListener('input', function () { calc('slider'); interacted('size') })
    LF.addEventListener('input', function () { lfTouched = true; calc(); interacted('rail') })
    root.addEventListener('change', function (e) { if (e.target.type === 'radio') { calc(); interacted(e.target.getAttribute('data-calc-group')) } })
    if ('IntersectionObserver' in window) { var seen = false, io = new IntersectionObserver(function (es) { if (!seen && es[0].isIntersecting) { seen = true; io.disconnect(); ev('deck_calculator_view', { calculator_page: page }) } }, { threshold: 0.35 }); io.observe(root) }
    // "Discuss my project": carry the selections into the estimate form so nothing is typed twice
    var cta = $('[data-calc-cta]')
    cta && cta.addEventListener('click', function () {
      remember(); try { var c = JSON.parse(sessionStorage.getItem('odp_calc') || '{}'); c.used = 1; sessionStorage.setItem('odp_calc', JSON.stringify(c)) } catch (e) {}
      var sec = d.querySelector(root.getAttribute('data-calc-target') || '#estimate') || d.querySelector('#estimate')
      if (sec) {
        var tab = sec.querySelector('[data-lead-tab="residential"]'); if (tab && !tab.classList.contains('on')) tab.click()
        var form = sec.querySelector('form[data-form="residential"]') || sec.querySelector('form[data-form]')
        if (form) {
          var svc = form.querySelector('select[name="service"]'); if (svc && !svc.value) { svc.value = 'Deck'; svc.dispatchEvent(new Event('input', { bubbles: true })) }
          var size = form.querySelector('input[name="size"]'); if (size && !size.value) size.value = snap.l + ' × ' + snap.w + ' ft'
          var chip = form.querySelector('[data-ef-choice="material"] [data-value="' + snap.material + '"]'); if (chip && !chip.classList.contains('on')) chip.click()
          var msg = form.querySelector('textarea[name="message"]'); if (msg && !msg.value) msg.value = state
          var det = msg && msg.closest('details'); if (det) det.open = true
        }
      }
      ev('calculator_quote', { value_text: state }) // existing event, kept for continuity
      ev('deck_calculator_inquiry_click', { calculator_page: page, material: snap.material })
    })
    calc()
  })
})()

// occasion bar: shows the occasion whose MM-DD range includes today (content/collections/occasions.json)
;(function () {
  var d = document, el = d.getElementById('odp-occasions'); if (!el) return
  var cfg; try { cfg = JSON.parse(el.textContent) } catch (e) { return }
  if (!cfg || !cfg.enabled) return
  var now = new Date(), md = ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2)
  var forced = (location.search.match(/[?&]occasion=([\w-]+)/) || [])[1]
  var inRange = function (s, e) { return s <= e ? md >= s && md <= e : md >= s || md <= e }
  var o = (cfg.items || []).filter(function (x) { return forced ? x.id === forced : inRange(x.start, x.end) })[0]
  if (!o) return
  var key = 'odp_occ_closed_' + o.id
  try { if (!forced && localStorage.getItem(key)) return } catch (e) {}
  var icons = { christmas: ['🎄', '🎁'], halloween: ['🎃', '👻'], fathers: ['🔥', '🍔'], mothers: ['💐', '🌷'], canada: ['🍁', '🍁'], thanksgiving: ['🍂', '🦃'], spring: ['🌱', '☀️'], plain: ['', ''] }
  var ic = icons[o.theme] || icons.plain
  var esc = function (t) { return String(t || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  var bar = d.createElement('div'); bar.className = 'occ occ-' + esc(o.theme); bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Announcement')
  var lights = ''
  if (o.theme === 'christmas') { var cols = ['#FF4B4B', '#FFD34D', '#4BD37A', '#4BB3FF', '#FF7AD9']; for (var i = 0; i < 24; i++) lights += '<i style="--c:' + cols[i % 5] + ';--d:' + (i % 7) * 0.25 + 's"></i>'; lights = '<span class="occ-lights" aria-hidden="true">' + lights + '</span>' }
  bar.innerHTML = lights + '<span class="occ-msg">' + (ic[0] ? '<span class="occ-ico" aria-hidden="true">' + ic[0] + '</span>' : '') + '<span class="occ-long">' + esc(o.message) + '</span><span class="occ-short">' + esc(o.short || o.message) + '</span>' + (ic[1] ? '<span class="occ-ico" aria-hidden="true">' + ic[1] + '</span>' : '') + '</span>' +
    (o.link && o.cta ? '<a class="occ-cta" href="' + esc(o.link) + '">' + esc(o.cta) + '</a>' : '') + '<button type="button" class="occ-x" aria-label="Close announcement">×</button>'
  if (o.link) { bar.setAttribute('data-href', o.link); bar.addEventListener('click', function (e) { if (innerWidth <= 640 && !e.target.closest('.occ-x')) location.href = o.link }) }
  d.body.insertBefore(bar, d.body.firstChild); d.documentElement.classList.add('has-occ')
  bar.querySelector('.occ-x').addEventListener('click', function () { bar.remove(); d.documentElement.classList.remove('has-occ'); try { localStorage.setItem(key, '1') } catch (e) {} })
})()

/* SEO pages: "Read more" folds. The text is always in the page; this only changes the visible height. */
;(function () {
  var d = document
  d.querySelectorAll('[data-fold]').forEach(function (f) {
    var body = f.querySelector('.fold-body'), btn = f.querySelector('.fold-btn')
    if (!body || !btn) return
    if (body.scrollHeight <= body.clientHeight + 16) { f.classList.add('open'); btn.hidden = true; return }
    btn.addEventListener('click', function () {
      var open = f.classList.toggle('open')
      btn.setAttribute('aria-expanded', open ? 'true' : 'false')
      btn.textContent = open ? btn.getAttribute('data-less') : btn.getAttribute('data-more')
      if (!open) { var y = f.getBoundingClientRect().top + scrollY - 120; if (scrollY > y) scrollTo({ top: y, behavior: 'smooth' }) }
    })
  })
})()

/* Arriving on #estimate: go straight to the form tabs (on phones the intro text sits above the form) */
;(function () {
  function go() {
    if (location.hash !== '#estimate') return
    var t = document.querySelector('#estimate [data-lead-tabs]') || document.getElementById('estimate')
    if (t) t.scrollIntoView({ block: 'start' })
  }
  if (document.readyState === 'complete') setTimeout(go, 60); else addEventListener('load', function () { setTimeout(go, 60) })
  addEventListener('hashchange', go)
  // ---------- Property Insights box on SEO pages (src/property-insights.tsx PiBox) ----------
  // Google autocomplete (assets/pi-places.js) loads only on the first tap into the field.
  ;(function () {
    var boxes = document.querySelectorAll('[data-pi-box]'); if (!boxes.length) return
    var loaded = false
    document.addEventListener('focusin', function (e) {
      var inp = e.target, f = inp && inp.closest && inp.closest('[data-pi-box]'); if (!f || loaded || !inp.matches('[data-pi-places]')) return
      loaded = true; var s = document.createElement('script'); s.src = f.getAttribute('data-places'); s.async = true
      s.onload = function () { if (document.activeElement === inp) inp.dispatchEvent(new Event('focus')) } // pi-places listens for focus
      document.head.appendChild(s)
    })
    Array.prototype.forEach.call(boxes, function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault()
        var i = f.querySelector('[data-pi-street]'), v = i.value.trim(), st = f.querySelector('[data-pi-box-status]')
        if (!/\d/.test(v) || v.replace(/[^a-z]/gi, '').length < 3) { if (st) { st.textContent = 'Enter your street address with the house number, for example 123 Maple Crescent.'; st.classList.add('bad') } i.focus(); return }
        var src = (f.getAttribute('data-src') || '').replace(/[^a-z0-9-]/g, '').slice(0, 80)
        try { sessionStorage.setItem('pi_address', JSON.stringify({ street: v, unit: i.getAttribute('data-pi-unit') || '', postal: i.getAttribute('data-pi-postal') || '', start: true })) } catch (x) {}
        var url = f.getAttribute('action') + (src ? '?pi_src=' + encodeURIComponent(src) : ''), gone = false
        var go = function () { if (!gone) { gone = true; location.href = url } }
        if (window.gtag) { window.gtag('event', 'pi_start', { page_name: src, transport_type: 'beacon', event_callback: go }); setTimeout(go, 500) } else go()
      })
    })
  })()

  // TrexPro: Trex's catalogue in a pop-up; the frame only loads the first time it opens
  ;(function () {
    var d = document, pop = d.querySelector('[data-trex-pop]'), btn = d.querySelector('[data-trex-open]')
    if (!pop || !btn) return
    var fr = pop.querySelector('iframe')
    var close = function () { if (pop.open) pop.close(); d.documentElement.classList.remove('trex-open') }
    btn.addEventListener('click', function () {
      if (!fr.src) fr.src = fr.getAttribute('data-src')
      if (pop.showModal) pop.showModal(); else pop.setAttribute('open', '')
      d.documentElement.classList.add('trex-open')
    })
    pop.querySelector('[data-trex-close]').addEventListener('click', close)
    pop.addEventListener('click', function (e) { if (e.target === pop) close() })
    pop.addEventListener('close', function () { d.documentElement.classList.remove('trex-open') })
    if (location.hash === '#trex-colours') btn.click()
  })()

  // careers application (/careers): roles show their extra questions; files checked before sending
  ;(function () {
    var f = document.querySelector('[data-careers-form]'); if (!f) return
    var err = f.querySelector('[data-cr-err]'), blocks = [].slice.call(f.querySelectorAll('[data-cr-show]'))
    var roles = function () { return [].slice.call(f.querySelectorAll('[name="roles"]:checked')).map(function (c) { return c.value }) }
    // a block shows when any picked role is in its data-cr-show list; before a role is picked, only data-cr-default blocks show
    var sync = function () { var r = roles(); blocks.forEach(function (b) { b.hidden = r.length ? !b.getAttribute('data-cr-show').split('|').some(function (x) { return r.indexOf(x) >= 0 }) : !b.hasAttribute('data-cr-default') }) }
    f.addEventListener('change', function (e) { if (e.target.name === 'roles') sync() }); sync()
    // "Apply for this role" links tick that role in the form
    document.querySelectorAll('[data-cr-pick]').forEach(function (a) { a.addEventListener('click', function () { var c = f.querySelector('[name="roles"][value="' + a.getAttribute('data-cr-pick') + '"]'); if (c) { c.checked = true; sync() } }) })
    f.addEventListener('submit', function (e) {
      e.preventDefault(); err.textContent = ''
      if (!roles().length) { err.textContent = 'Please pick at least one role.'; f.querySelector('[name="roles"]').focus(); return }
      var bad = [].slice.call(f.querySelectorAll('[required]')).filter(function (i) { if (i.closest('[hidden]')) return false; if (i.type === 'radio') return !f.querySelector('[name="' + i.name + '"]:checked'); return !String(i.value).trim() })[0]
      if (bad) { err.textContent = 'Please answer every question.'; bad.focus(); return }
      if (!f.portfolio.closest('[hidden]') && !/^https?:\/\/\S+\.\S+/i.test(f.portfolio.value.trim()) && !/^\S+\.\S+/.test(f.portfolio.value.trim())) { err.textContent = 'Please add a link to your work.'; f.portfolio.focus(); return }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.value)) { err.textContent = 'Please check your email.'; f.email.focus(); return }
      if (f.phone.value.replace(/\D/g, '').length < 10) { err.textContent = 'Please check your phone number.'; f.phone.focus(); return }
      var res = f.resume.files[0], ph = [].slice.call(f.photos.files)
      if (res && (res.size > 10 * 1024 * 1024 || !/\.(pdf|docx?)$/i.test(res.name))) { err.textContent = 'Your resume needs to be a PDF or Word file under 10 MB.'; return }
      if (ph.length > 6) { err.textContent = 'Please choose up to 6 photos.'; return }
      if (ph.reduce(function (a, p) { return a + p.size }, 0) + (res ? res.size : 0) > 15 * 1024 * 1024) { err.textContent = 'Your files are too large together (15 MB max). Try fewer or smaller photos.'; return }
      var btn = f.querySelector('[type=submit]'), label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Sending...'
      fetch('/api/careers', { method: 'POST', body: new FormData(f) }).then(function (r) { return r.json().catch(function () { return {} }).then(function (j) { return { ok: r.ok, j: j } }) }).then(function (x) {
        btn.disabled = false; btn.innerHTML = label
        if (x.ok) { f.hidden = true; var t = document.querySelector('[data-cr-thanks]'); t.hidden = false; t.focus(); return }
        err.textContent = (x.j && x.j.error) || 'Something went wrong. Please call or text 613-639-1744.'
      }).catch(function () { btn.disabled = false; btn.innerHTML = label; err.textContent = 'We could not send your application. Check your connection, or call or text 613-639-1744.' })
    })
  })()
})()
