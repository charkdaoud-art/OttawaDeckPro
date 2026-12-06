/* Property Insights address autocomplete (Google Places API, New).
   - Suggestions come only from Google, limited to Ottawa-area street addresses in Canada. Never from our permit database.
   - Choosing a suggestion fills the street, unit and postal code from Google's address. The lookup itself is unchanged:
     the same exact-match API with the same rate limits, and the homeowner still confirms and submits.
   - Google's script loads only when the homeowner first focuses an address field, and only if a key is configured
     (GET /api/property/places-config, from PI_GOOGLE_MAPS_KEY). Without a key the field is a plain text input.
   - Cost control: one session token per address search, ended by one Place Details (Essentials) call; at most
     12 suggestion requests per session; 280 ms debounce; no requests until a number and 4+ characters are typed. */
(function () {
  var inputs = document.querySelectorAll('input[data-pi-places]')
  if (!inputs.length || !window.fetch || !window.Promise) return
  var cfgP = null, libP = null, uid = 0
  var BOUNDS = { south: 44.96, west: -76.36, north: 45.54, east: -75.25 } // City of Ottawa
  function cfg() { return cfgP || (cfgP = fetch('/api/property/places-config').then(function (r) { return r.ok ? r.json() : {} }).catch(function () { return {} })) }
  function lib(key) {
    return libP || (libP = new Promise(function (res, rej) {
      window.__piPlacesReady = res
      var s = document.createElement('script')
      s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) + '&v=weekly&loading=async&libraries=places&language=en&region=CA&callback=__piPlacesReady'
      s.async = true; s.onerror = rej; document.head.appendChild(s)
    }).then(function () { return google.maps.importLibrary('places') }))
  }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  var txt = function (t) { return t ? (t.text != null ? t.text : String(t)) : '' }

  Array.prototype.forEach.call(inputs, function (inp) {
    var P = null, token = null, reqs = 0, seq = 0, timer = null, last = '', items = [], active = -1
    var form = inp.form, wrap = inp.closest('.pi-input') || inp.parentNode, id = 'pi-ac-' + (++uid)
    var box = document.createElement('div')
    box.className = 'pi-ac'; box.id = id; box.setAttribute('role', 'listbox'); box.hidden = true
    wrap.classList.add('pi-ac-wrap'); wrap.appendChild(box)
    inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false'); inp.setAttribute('aria-controls', id)

    inp.addEventListener('focus', function () {
      if (P) return
      cfg().then(function (c) { if (c && c.key) return lib(c.key).then(function (l) { P = l; inp.setAttribute('autocomplete', 'off') }) }).catch(function () {})
    })
    inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(suggest, 280) })
    inp.addEventListener('keydown', function (e) {
      if (box.hidden) return
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); move(e.key === 'ArrowDown' ? 1 : -1) }
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(items[active]) }
      else if (e.key === 'Escape') close()
    })
    inp.addEventListener('blur', function () { setTimeout(close, 150) })

    function suggest() {
      var q = inp.value.trim()
      if (!P || q.length < 4 || !/\d/.test(q)) { if (q.length < 4) close(); return }
      if (q === last || reqs >= 12) return
      last = q; reqs++
      if (!token) token = new P.AutocompleteSessionToken()
      var my = ++seq
      P.AutocompleteSuggestion.fetchAutocompleteSuggestions({ input: q, sessionToken: token, includedRegionCodes: ['ca'], locationRestriction: BOUNDS, includedPrimaryTypes: ['street_address', 'premise', 'subpremise'], language: 'en' })
        .then(function (r) {
          if (my !== seq) return
          items = (r.suggestions || []).map(function (s) { return s.placePrediction }).filter(function (p) {
            var sec = txt(p && p.secondaryText)
            return p && /\bON\b|Ontario/.test(sec) && !/\bQC\b|Québec|Quebec/.test(sec) // Ottawa side only
          }).slice(0, 5)
          render()
        }).catch(close)
    }
    function render() {
      active = -1
      if (!items.length) return close()
      box.innerHTML = items.map(function (p, i) {
        return '<div class="pi-ac-i" role="option" id="' + id + '-' + i + '" aria-selected="false" data-i="' + i + '"><b>' + esc(txt(p.mainText)) + '</b><span>' + esc(txt(p.secondaryText)) + '</span></div>'
      }).join('') + '<div class="pi-ac-g"><img src="https://maps.gstatic.com/mapfiles/api-3/images/powered-by-google-on-white3_hdpi.png" alt="Powered by Google" width="122" height="15" loading="lazy"></div>'
      Array.prototype.forEach.call(box.querySelectorAll('.pi-ac-i'), function (el) {
        el.addEventListener('mousedown', function (e) { e.preventDefault(); pick(items[+el.getAttribute('data-i')]) })
      })
      box.hidden = false; inp.setAttribute('aria-expanded', 'true')
    }
    function move(d) {
      var opts = box.querySelectorAll('.pi-ac-i'); if (!opts.length) return
      active = (active + d + opts.length) % opts.length
      Array.prototype.forEach.call(opts, function (o, i) { o.classList.toggle('on', i === active); o.setAttribute('aria-selected', i === active ? 'true' : 'false') })
      inp.setAttribute('aria-activedescendant', id + '-' + active)
    }
    function close() { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant') }
    function set(name, v) { var f = form && form.querySelector('[name="' + name + '"]'); if (f && v) { f.value = v; var d = f.closest('details'); if (d) d.open = true } }
    function pick(p) {
      if (!p) return
      close(); inp.value = txt(p.mainText); last = inp.value
      // one Place Details (Essentials) call ends the session: the exact street number, street, unit and postal code
      p.toPlace().fetchFields({ fields: ['addressComponents'] }).then(function (r) {
        var c = {}; ((r.place || r).addressComponents || []).forEach(function (a) { (a.types || []).forEach(function (t) { c[t] = a.longText || a.long_name || '' }) })
        if (c.street_number && c.route) inp.value = c.street_number + ' ' + c.route
        set('unit', c.subpremise); set('postal', c.postal_code)
        if (!form || !form.querySelector('[name="unit"]')) { inp.setAttribute('data-pi-unit', c.subpremise || ''); inp.setAttribute('data-pi-postal', c.postal_code || '') }
      }).catch(function () {}).then(function () {
        token = null; reqs = 0
        inp.dispatchEvent(new Event('change', { bubbles: true }))
        var next = form && form.querySelector('[name="confirm"]'); if (next) next.focus()
      })
    }
  })
})()
