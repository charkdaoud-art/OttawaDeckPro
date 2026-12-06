/* Property Insights planning toolkit (loaded before property-insights.js on /property-insights only).
   Everything here runs in the browser from data already on the page: no external APIs, no paid services, no tracking.
   - Sun and orientation: solar positions calculated for Ottawa or Gatineau. Geometry only: trees, buildings and fences are not known.
   - Lifespan and maintenance, 10/20-year cost comparison: assumptions from content/collections/ownership.json
     (draft until the owner confirms) and prices from pricing.json, all editable on the page, labelled illustrative.
   - Neighbourhood insights: broad-area aggregates returned with the unlocked report (server enforces minimum counts).
   - Recommendations and checklist: transparent rules from the report and the visitor's own answers. */
;(function () {
  'use strict'
  var d = document, CFG = window.ODP_PI || {}, P = CFG.plan || {}
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  var money = function (n) { n = Math.round(n / 100) * 100; return '$' + n.toLocaleString('en-CA') }
  var store = { get: function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch (e) { return null } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} } }

  // ---------- sun (standard solar position equations, accurate to about a minute for planning) ----------
  var R = Math.PI / 180
  function sunPos(t, lat, lon) {
    var dd = t / 86400000 - 10957.5
    var g = (357.529 + 0.98560028 * dd) * R, q = 280.459 + 0.98564736 * dd
    var L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * R, e = (23.439 - 0.00000036 * dd) * R
    var ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L))
    var gmst = (18.697374558 + 24.06570982441908 * dd) % 24, H = (gmst * 15 + lon) * R - ra
    var la = lat * R
    var alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H))
    var az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(H))
    return { alt: alt / R, az: (az / R + 360) % 360 }
  }
  var SEASONS = [['spring', 'Spring equinox', 2027, 2, 20, 4], ['summer', 'Summer solstice', 2027, 5, 21, 4], ['fall', 'Fall equinox', 2027, 8, 22, 4], ['winter', 'Winter solstice', 2027, 11, 21, 5]]
  var fmt = function (t) { return new Date(t).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Toronto' }) }
  var DIRS = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 }
  var DIR_NAME = { N: 'north', NE: 'northeast', E: 'east', SE: 'southeast', S: 'south', SW: 'southwest', W: 'west', NW: 'northwest' }
  var compass = function (az) { return ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(az / 45) % 8] }
  function solar(lat, lon, facing) {
    return SEASONS.map(function (s) {
      var start = Date.UTC(s[2], s[3], s[4], s[5], 0), rise = null, set = null, noon = { alt: -90 }, yardMin = 0, path = []
      for (var m = 0; m < 1440; m += 2) {
        var t = start + m * 60000, p = sunPos(t, lat, lon)
        if (p.alt > -0.833) { if (rise === null) rise = { t: t, az: p.az }; set = { t: t, az: p.az } }
        if (p.alt > noon.alt) noon = { alt: p.alt, az: p.az, t: t }
        if (p.alt > 0 && m % 20 === 0) path.push(p)
        if (facing != null && p.alt > 0 && Math.abs(((p.az - facing + 540) % 360) - 180) < 90) yardMin += 2
      }
      return { id: s[0], label: s[1], rise: rise, set: set, daylight: rise && set ? (set.t - rise.t) / 3600000 : 0, noonAlt: noon.alt, noon: noon.t, yardHours: yardMin / 60, path: path }
    })
  }
  function yardSplit(lat, lon, facing, season) { // morning vs afternoon hours of sun on the yard side (split at solar noon)
    var s = SEASONS.filter(function (x) { return x[0] === season })[0], start = Date.UTC(s[2], s[3], s[4], s[5], 0), noonT = 0, best = -90, mins = []
    for (var m = 0; m < 1440; m += 2) { var t = start + m * 60000, p = sunPos(t, lat, lon); if (p.alt > best) { best = p.alt; noonT = t } mins.push([t, p]) }
    var am = 0, pm = 0
    mins.forEach(function (x) { var p = x[1]; if (p.alt <= 0) return; var dlt = Math.abs(((p.az - facing + 540) % 360) - 180); if (dlt < 90) { if (x[0] < noonT) am += 2; else pm += 2 } })
    return { am: am / 60, pm: pm / 60 }
  }
  function compassSvg(sol, facing) {
    var cx = 130, cy = 130, r = 104
    var pt = function (az, rr) { return [cx + rr * Math.sin(az * R), cy - rr * Math.cos(az * R)] }
    var arc = function (s, rr, color, label) {
      var pts = s.path.map(function (p) { var k = rr * (1 - p.alt / 110); return pt(p.az, k).map(function (v) { return v.toFixed(1) }).join(',') })
      return '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="' + pt(s.rise.az, rr)[0].toFixed(1) + '" cy="' + pt(s.rise.az, rr)[1].toFixed(1) + '" r="4" fill="' + color + '"/><circle cx="' + pt(s.set.az, rr)[0].toFixed(1) + '" cy="' + pt(s.set.az, rr)[1].toFixed(1) + '" r="4" fill="' + color + '"/>'
    }
    var wedge = ''
    if (facing != null) {
      var a1 = facing - 90, a2 = facing + 90, p1 = pt(a1, r), p2 = pt(a2, r)
      wedge = '<path d="M' + cx + ',' + cy + ' L' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' A' + r + ',' + r + ' 0 0 1 ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1) + ' Z" fill="rgba(124,188,66,.14)"/>' +
        '<line x1="' + cx + '" y1="' + cy + '" x2="' + pt(facing, r - 14)[0].toFixed(1) + '" y2="' + pt(facing, r - 14)[1].toFixed(1) + '" stroke="#3E7A1F" stroke-width="3" marker-end="url(#pi-arr)"/>'
    }
    var ticks = ['N', 'E', 'S', 'W'].map(function (n, i) { var q = pt(i * 90, r + 14); return '<text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 5).toFixed(1) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#20252A">' + n + '</text>' }).join('')
    var summer = sol.filter(function (s) { return s.id === 'summer' })[0], winter = sol.filter(function (s) { return s.id === 'winter' })[0]
    return '<svg viewBox="0 0 260 260" class="pi-compass" role="img" aria-label="Compass showing the summer and winter sun paths' + (facing != null ? ' and the direction your backyard faces' : '') + '"><defs><marker id="pi-arr" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3E7A1F"/></marker></defs>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fff" stroke="#e6e1d6" stroke-width="2"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.5) + '" fill="none" stroke="#efebe3"/>' + wedge + ticks +
      arc(summer, r, '#E9A800') + arc(winter, r, '#5B8DB8') +
      '<rect x="' + (cx - 16) + '" y="' + (cy - 12) + '" width="32" height="24" rx="4" fill="#121614"/><text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">HOME</text></svg>'
  }
  function seasonBars(sol) {
    var max = 16
    return '<div class="pi-sbars">' + sol.map(function (s) {
      var h = s.daylight, y = s.yardHours
      return '<div class="pi-sbar"><div class="pi-sbar-col"><span class="day" style="height:' + (100 * h / max).toFixed(0) + '%"></span>' + (y ? '<span class="yard" style="height:' + (100 * Math.min(y, h) / max).toFixed(0) + '%"></span>' : '') + '</div><b>' + h.toFixed(1) + ' h</b><small>' + esc(s.label.split(' ')[0]) + '</small></div>'
    }).join('') + '</div>'
  }
  function sunAdvice(sol, facing, lat, lon) {
    var su = sol[1], wi = sol[3], out = []
    if (facing == null) return out
    var sp = yardSplit(lat, lon, facing, 'summer')
    var yh = su.yardHours
    if (yh >= 9) out.push(['Plan for shade', 'Your yard side sees the sun for about ' + yh.toFixed(0) + ' hours on a clear June day. A pergola, a covered deck or a louvred roof over seating and dining makes summer afternoons comfortable.'])
    if (sp.pm >= 4) out.push(['Evening sun and glare', 'Strong afternoon and evening sun reaches the yard side. Privacy screens on the west edge cut low sun at dinner time, and lighter board colours stay cooler underfoot than dark ones in full sun.'])
    if (sp.am >= 4 && sp.pm < 3) out.push(['Morning deck', 'Sun reaches the yard side mostly in the morning: a natural spot for a breakfast or coffee area near the house, with the yard in shade later in the day.'])
    if (yh < 5) out.push(['A shadier yard', 'With few hours of direct sun on the yard side, decks dry more slowly. Low-maintenance composite or PVC boards and good drainage under the deck help, and seating placed farther from the house catches more light.'])
    if (wi.yardHours < 3) out.push(['Winter sun is low', 'In December the sun stays low (about ' + wi.noonAlt.toFixed(0) + '° at noon) and the house shades much of the yard side. That matters for snow melt and for where you put stairs and walkways.'])
    out.push(['Light the evenings', 'Even in June the sun sets around ' + fmt(su.set.t).replace(/\.$/, '') + ', and in December before ' + fmt(wi.set.t).replace(/\.$/, '') + '. Step and post lighting extends the deck season into the evening.'])
    return out.slice(0, 4)
  }

  // ---------- lifespan, maintenance, cost ----------
  var MAT_ORDER = ['pt', 'cedar', 'composite', 'pvc']
  var MAT_LABEL = { pt: 'Pressure-treated', cedar: 'Cedar', composite: 'Composite', pvc: 'PVC' }
  var CARE = {
    pt: ['Clean and re-seal or stain on schedule, usually every couple of years in our climate.', 'Replace split or cupped boards and reset raised nails or screws.', 'Watch for soft wood around posts, stairs and the ledger board.'],
    cedar: ['Clean and refinish regularly to keep the colour and protect the wood.', 'Check for soft spots, splits and loose fasteners each spring.', 'Keep planters and rugs off the boards so they can dry.'],
    composite: ['Wash with soap and water or a cleaner your board maker approves. No staining or sealing.', 'Keep gaps clear of leaves so water drains.', 'The frame underneath is usually wood: inspect posts, joists and connections like any deck.'],
    pvc: ['Wash with soap and water. No staining or sealing.', 'Keep gaps clear so water drains.', 'Inspect the frame, posts and connections underneath every year.'],
  }
  var CALENDAR = [
    ['Spring', 'Walk the deck: boards, railings, stairs, posts and the connection to the house. Clean the surface. Re-seal wood if it is due.'],
    ['Summer', 'Sweep often, rinse spills from food and planters, move rugs and pots now and then so the boards dry evenly.'],
    ['Fall', 'Clear leaves from boards and gaps, check downspouts and drip edges that drain onto the deck, store or cover furniture.'],
    ['Winter', 'Use a plastic shovel, push along the boards, and use only the ice melt your decking maker allows. Keep stairs clear and lit.'],
  ]
  var WARN = ['Soft or spongy boards, especially near posts, stairs and the house', 'Railings or stairs that move when pushed', 'Sagging, bouncing or a deck that slopes more than it used to', 'Rust on hangers, bolts or connectors', 'Cracks or rot at the ledger board where the deck meets the house', 'Posts that lean or have heaved with frost']
  var A = function () { return JSON.parse(JSON.stringify((P.ownership || {}).materials || {})) }
  var assume = store.get('pi_cost_assume') || A()
  function costRow(id, area, years, withReplace) {
    var m = (P.prices || {})[id] || { low: 0, high: 0 }, a = assume[id] || {}
    var initial = area * (m.low + m.high) / 2
    var seals = a.sealEveryYears > 0 ? Math.floor(years / a.sealEveryYears) : 0
    var seal = seals * area * (a.sealPerSqFt || 0), clean = years * area * (a.cleanPerSqFtYear || 0), repairs = years * initial * (a.repairsPctYear || 0) / 100
    var repl = withReplace && a.lifespan && a.lifespan[0] < years ? initial : 0
    return { id: id, initial: initial, seal: seal, clean: clean, repairs: repairs, repl: repl, total: initial + seal + clean + repairs + repl, seals: seals }
  }

  // ---------- recommendations ----------
  var REC = {
    composite: ['Composite or PVC decking', 'No staining or sealing, and capped boards resist fading and stains. A popular upgrade when wood boards are worn out.', '/decks'],
    resurface: ['Deck resurfacing', 'New boards, stairs and railings on a sound frame. The structure must pass a professional check first.', '/decks'],
    multilevel: ['Multi-level deck', 'Separate levels for dining and lounging, and a gentler step down to the yard from a higher door.', '/decks'],
    railings: ['Aluminum or glass railings', 'Low-maintenance aluminum pickets or glass panels that keep the view open.', '/railings'],
    lighting: ['Integrated lighting', 'Low-voltage plug-in step and post lights make stairs safer and add evening hours.', '/decks'],
    privacy: ['Privacy screens', 'Aluminum or composite screens for privacy from neighbours and shelter from low sun.', '/decks'],
    covered: ['Covered outdoor living', 'A roof, pergola or screened porch for shade, rain cover and a longer season.', '/backyard-makeover'],
    pool: ['Poolside decking', 'Slip-conscious composite around the pool, with privacy screens and a lounge area.', '/decks'],
    kitchen: ['Outdoor kitchen and BBQ area', 'A dedicated cooking and dining zone, ideally near the door and out of the main walkway.', '/backyard-makeover'],
    wellness: ['Sauna and cold plunge', 'A custom outdoor wellness corner built into the deck.', '/wellness'],
  }
  function recs(result, st) {
    var sc = {}, add = function (k, v) { sc[k] = (sc[k] || 0) + v }
    var dk = result && result.deck, a = st.assessment, facing = st.facing, sun = st.sun
    var cats = {}; (result && result.events || []).forEach(function (e) { if (!e.superseded) { cats[e.category] = 1; (e.also || []).forEach(function (l) { cats[l] = 1 }) } })
    add('lighting', 2); add('railings', 1); add('composite', 2)
    if (dk && dk.found && !dk.removed) { if (dk.yearsSince >= 10) { add('resurface', 3); add('composite', 2); add('railings', 2) } else { add('lighting', 2); add('privacy', 1) } if (dk.details && (dk.details.level === 'upper' || dk.details.level === 'multi')) { add('multilevel', 3); add('railings', 2) } if (dk.details && dk.details.covered) add('lighting', 2) }
    if (a) { if (a.result === 'resurfacing') add('resurface', 4); if (a.result === 'replacement') { add('composite', 3); add('multilevel', 1) } if (a.result === 'new_build') { add('composite', 2); add('multilevel', 1) } if (/railing/i.test((a.reasons || []).join(' '))) add('railings', 3) }
    if (cats.pool || cats['Swimming pool'] || cats.hot_tub) { add('pool', 6); add('privacy', 2) }
    if (cats.covered_structure || cats.pergola || cats.sunroom) add('kitchen', 2)
    if (sun && sun.summerYard >= 9) { add('covered', 4); add('privacy', 1) }
    if (sun && sun.pm >= 4) add('privacy', 3)
    if (sun && sun.summerYard < 5) add('composite', 2)
    if (result && /Townhouse|Semi/.test(result.buildingType || '')) add('privacy', 3)
    add('kitchen', 1); add('covered', 1); add('wellness', 1)
    return Object.keys(sc).sort(function (x, y) { return sc[y] - sc[x] }).slice(0, 6).concat(sc.wellness ? [] : [])
  }
  function recsHtml(result, st) {
    var ph = CFG.recPhotos || {}
    var list = recs(result, st)
    if (list.indexOf('wellness') < 0) list = list.slice(0, 5).concat(['wellness'])
    return '<div class="pi-recs">' + list.map(function (k) { var r = REC[k], p = ph[k]; return '<a class="pi-rec" href="' + esc(CFG.links && CFG.links[r[2]] || r[2]) + '">' + (p ? '<img src="' + esc(p.src) + '" alt="' + esc(p.alt) + '" loading="lazy" decoding="async">' : '') + '<div><b>' + esc(r[0]) + '</b><p>' + esc(r[1]) + '</p></div></a>' }).join('') + '</div><p class="pi-small">Suggestions come from your report and your answers. Photos are Ottawa Deck Pro projects.</p>'
  }

  // ---------- neighbourhood ----------
  function areaHtml(ar) {
    if (!ar) return ''
    var yrs = Object.keys(ar.deckByYear), max = Math.max.apply(null, yrs.map(function (y) { return ar.deckByYear[y] }).concat([1]))
    return '<div class="pi-area"><div class="pi-area-head"><p class="eyebrow text-bronze-dark">Neighbourhood insights</p><h3 class="pi-h3">Outdoor living in ' + esc(ar.name) + '</h3><p class="pi-small">Totals for the whole area from the records we have. No individual properties are shown.</p></div>' +
      '<dl class="pi-area-stats"><div><dt>Homes with recorded permits</dt><dd>' + ar.properties.toLocaleString('en-CA') + '</dd></div><div><dt>Deck permits</dt><dd>' + ar.deckPermits.toLocaleString('en-CA') + '</dd></div><div><dt>Pool and hot tub permits</dt><dd>' + ar.poolPermits.toLocaleString('en-CA') + '</dd></div><div><dt>Addition permits</dt><dd>' + ar.additionPermits.toLocaleString('en-CA') + '</dd></div></dl>' +
      (yrs.length ? '<p class="pi-area-l">Deck permits by year</p><div class="pi-spark">' + yrs.map(function (y) { var v = ar.deckByYear[y]; return '<span title="' + y + ': ' + v + '"><i style="height:' + (100 * v / max).toFixed(0) + '%"></i><em>' + y.slice(2) + '</em></span>' }).join('') + '</div><p class="pi-small">Gaps are years we do not have, or partial years.</p>' : '') +
      (ar.top && ar.top.length ? '<p class="pi-area-l">Most common recorded improvements</p><ol class="pi-top">' + ar.top.map(function (t) { return '<li><span>' + esc(t.label) + '</span><b>' + t.count.toLocaleString('en-CA') + '</b></li>' }).join('') + '</ol>' : '') + '</div>'
  }
  function deckDetailsHtml(dt) {
    if (!dt) return ''
    var rows = []
    if (dt.areaSqFt) rows.push(['Recorded deck area', 'about ' + dt.areaSqFt + ' sq ft'])
    if (dt.level) rows.push(['Level', { ground: 'Ground level', upper: 'Upper level or second storey', multi: 'Multi-level', roof: 'Rooftop' }[dt.level]])
    if (dt.covered) rows.push(['Cover', 'Covered'])
    if (dt.yard) rows.push(['Location', dt.yard[0].toUpperCase() + dt.yard.slice(1) + ' yard'])
    if (!rows.length) return ''
    return '<div class="pi-dd"><p><b>From the permit description</b></p><dl>' + rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>' }).join('') + '</dl>' + (dt.areaSqFt ? '<p class="pi-dd-note">Area is the square footage recorded on a deck-only permit. It may not match what was built.</p>' : '') + '</div>'
  }

  // ---------- planning toolkit section (#pi-plan) ----------
  var S = { facing: (store.get('pi_facing') || {}).f || null, mat: null, years: 20, replace: true }
  function loc() { var r = (window.PI_STATE && window.PI_STATE.result) || {}; return r.region === 'QC' ? (CFG.geo || {}).QC : (CFG.geo || {}).ON }
  function sunInfo() { var g = loc() || { lat: 45.42, lon: -75.70 }, f = S.facing ? DIRS[S.facing] : null, sol = solar(g.lat, g.lon, f); var sp = f != null ? yardSplit(g.lat, g.lon, f, 'summer') : { am: 0, pm: 0 }; return { g: g, f: f, sol: sol, summerYard: f != null ? sol[1].yardHours : null, pm: sp.pm, am: sp.am } }
  function renderSun(box) {
    var si = sunInfo(), sol = si.sol
    var place = si.g.name || 'Ottawa'
    box.innerHTML = '<div class="pi-sun"><div class="pi-sun-viz">' + compassSvg(sol, si.f) + '<p class="pi-legend"><i class="su"></i>Summer sun path <i class="wi"></i>Winter sun path' + (si.f != null ? ' <i class="yd"></i>Yard side' : '') + '</p></div><div>' +
      '<p class="pi-q-l">Which way does your backyard face?</p><p class="pi-small" style="margin-top:2px">Stand at the back door and look into the yard. Optional, and saved only in this browser.</p><div class="pi-dirs">' + Object.keys(DIRS).map(function (k) { return '<button type="button" data-pi-dir="' + k + '" class="' + (S.facing === k ? 'on' : '') + '" aria-pressed="' + (S.facing === k) + '">' + k + '</button>' }).join('') + '</div>' +
      '<table class="pi-sun-t"><thead><tr><th></th><th>Sunrise</th><th>Sunset</th><th>Daylight</th>' + (si.f != null ? '<th>Sun on yard side</th>' : '<th>Noon sun height</th>') + '</tr></thead><tbody>' + sol.map(function (s) { return '<tr><th>' + esc(s.label) + '</th><td>' + fmt(s.rise.t) + '<small>' + compass(s.rise.az) + '</small></td><td>' + fmt(s.set.t) + '<small>' + compass(s.set.az) + '</small></td><td>' + s.daylight.toFixed(1) + ' h</td><td>' + (si.f != null ? 'about ' + s.yardHours.toFixed(1) + ' h' : s.noonAlt.toFixed(0) + '°') + '</td></tr>' }).join('') + '</tbody></table>' +
      seasonBars(sol) + '</div></div>' +
      (si.f != null ? '<div class="pi-advice">' + sunAdvice(sol, si.f, si.g.lat, si.g.lon).map(function (a) { return '<div><b>' + esc(a[0]) + '</b><p>' + esc(a[1]) + '</p></div>' }).join('') + '</div>' : '<p class="pi-note">Pick a direction to see how many hours the sun reaches the yard side of your home in each season, and what that means for shade, seating and materials.</p>') +
      '<p class="pi-small">Calculated sun positions for ' + esc(place) + ' on clear days. “Sun on yard side” is geometry only: it does not know about trees, neighbouring buildings, fences or your roofline, which can shade your yard.</p>'
    box.querySelectorAll('[data-pi-dir]').forEach(function (b) { b.addEventListener('click', function () { S.facing = S.facing === b.getAttribute('data-pi-dir') ? null : b.getAttribute('data-pi-dir'); store.set('pi_facing', { f: S.facing }); renderSun(box); refresh() }) })
  }
  function currentMat() { var a = window.PI_STATE && window.PI_STATE.assessment; var m = S.mat || (a && a.material && a.material !== 'unknown' ? a.material : null); return m || 'pt' }
  function renderCare(box) {
    var m = currentMat(), a = assume[m] || {}, conf = (P.ownership || {}).confirmed
    var dk = window.PI_STATE && window.PI_STATE.result && window.PI_STATE.result.deck
    var age = dk && dk.found && !dk.removed ? dk.yearsSince : null
    box.innerHTML = '<div class="pi-mat-tabs">' + MAT_ORDER.map(function (k) { return '<button type="button" data-pi-mat="' + k + '" class="' + (k === m ? 'on' : '') + '">' + MAT_LABEL[k] + '</button>' }).join('') + '</div>' +
      '<div class="pi-care"><div class="pi-life"><p class="pi-q-l">Typical lifespan range' + (conf ? '' : ' <span class="pi-draft">draft</span>') + '</p><p class="pi-life-n">' + (a.lifespan ? a.lifespan[0] + ' to ' + a.lifespan[1] + ' years' : 'Varies') + '</p><p class="pi-small">' + esc(a.lifespanNote || '') + '</p>' +
      (age != null ? '<p class="pi-note">Your deck permit is about ' + age + ' years old. Age alone does not tell you how much life is left: the frame, footings and upkeep matter more. A condition check or a professional assessment will.</p>' : '') + '</div>' +
      '<div><p class="pi-q-l">Maintenance</p><ul class="pi-reasons">' + CARE[m].map(function (t) { return '<li>' + esc(t) + '</li>' }).join('') + '</ul></div></div>' +
      '<p class="pi-q-l" style="margin-top:20px">Seasonal calendar</p><div class="pi-cal">' + CALENDAR.map(function (c) { return '<div><b>' + c[0] + '</b><p>' + esc(c[1]) + '</p></div>' }).join('') + '</div>' +
      '<p class="pi-q-l" style="margin-top:20px">Warning signs to have checked</p><ul class="pi-warnlist">' + WARN.map(function (w) { return '<li>' + esc(w) + '</li>' }).join('') + '</ul>' +
      '<div class="pi-paths" style="margin-top:16px"><div class="pi-path"><b>Repair</b><p>Problems in specific spots on a sound frame.</p></div><div class="pi-path"><b>Resurface</b><p>Boards and railings worn, frame and footings sound (confirmed by a professional).</p></div><div class="pi-path"><b>Replace</b><p>Structural concerns, widespread rot, or a new size and layout.</p></div><div class="pi-path"><b>Next step</b><p><a href="#assess" class="underline">Take the condition check</a> or <a href="#estimate" class="underline">ask for a professional assessment</a>.</p></div></div>' +
      '<p class="pi-small">General guidance only. Never a structural certification or a prediction of remaining life.</p>'
    box.querySelectorAll('[data-pi-mat]').forEach(function (b) { b.addEventListener('click', function () { S.mat = b.getAttribute('data-pi-mat'); renderCare(box) }) })
  }
  function calcArea() { var r = d.querySelector('#pi-cost [data-calc-area]'); var v = r ? parseInt(r.textContent.replace(/\D/g, ''), 10) : 0; var dk = window.PI_STATE && window.PI_STATE.result && window.PI_STATE.result.deck; return (window.PI_STATE && window.PI_STATE.calcTouched && v) || (dk && dk.details && dk.details.areaSqFt) || v || 300 }
  function renderCost(box) {
    var area = S.area || calcArea(), years = S.years, rows = MAT_ORDER.map(function (k) { return costRow(k, area, years, S.replace) })
    var max = Math.max.apply(null, rows.map(function (r) { return r.total }))
    var conf = (P.ownership || {}).confirmed
    box.innerHTML = '<div class="pi-cost-ctl"><label>Deck size <input type="number" min="40" max="2000" value="' + area + '" data-pi-c-area> sq ft</label><div class="pi-seg" role="group" aria-label="Period">' + [10, 20].map(function (y) { return '<button type="button" data-pi-c-y="' + y + '" class="' + (y === years ? 'on' : '') + '">' + y + ' years</button>' }).join('') + '</div><label class="pi-chk"><input type="checkbox" data-pi-c-r ' + (S.replace ? 'checked' : '') + '> Include a re-deck if the period is longer than the low end of the lifespan range</label></div>' +
      '<div class="pi-cost-bars">' + rows.map(function (r) {
        var seg = function (v, cls) { return v > 0 ? '<i class="' + cls + '" style="width:' + (100 * v / max).toFixed(1) + '%"></i>' : '' }
        return '<div class="pi-cbar"><b>' + MAT_LABEL[r.id] + '</b><div class="pi-cbar-t">' + seg(r.initial, 'c0') + seg(r.seal, 'c1') + seg(r.clean + r.repairs, 'c2') + seg(r.repl, 'c3') + '</div><span>' + money(r.total) + '</span></div>'
      }).join('') + '</div><p class="pi-legend"><i class="c0"></i>Build <i class="c1"></i>Staining and sealing <i class="c2"></i>Cleaning and repairs <i class="c3"></i>Re-deck</p>' +
      '<details class="pi-assume"><summary>See and edit the assumptions' + (conf ? '' : ' (draft values)') + '</summary><table><thead><tr><th></th><th>Build $/sq ft</th><th>Seal every (yrs)</th><th>Seal $/sq ft</th><th>Cleaning $/sq ft/yr</th><th>Repairs %/yr</th><th>Lifespan low (yrs)</th></tr></thead><tbody>' +
      MAT_ORDER.map(function (k) { var a = assume[k] || {}, m = (P.prices || {})[k] || {}; var inp = function (f, v, st) { return '<td><input type="number" step="' + (st || 0.05) + '" min="0" value="' + v + '" data-pi-a="' + k + '.' + f + '"></td>' }; return '<tr><th>' + MAT_LABEL[k] + '</th><td>$' + m.low + ' to $' + m.high + '</td>' + inp('sealEveryYears', a.sealEveryYears || 0, 1) + inp('sealPerSqFt', a.sealPerSqFt || 0) + inp('cleanPerSqFtYear', a.cleanPerSqFtYear || 0) + inp('repairsPctYear', a.repairsPctYear || 0, 0.1) + inp('lifespan0', (a.lifespan || [0])[0], 1) + '</tr>' }).join('') +
      '</tbody></table><button type="button" class="pi-reset" data-pi-a-reset>Reset to our defaults</button></details>' +
      '<p class="pi-small">Illustrative estimates, not a quote. Build cost uses the middle of our deck calculator range for the boards and frame only (railings and stairs are extra and similar for every material). Prices are today’s, before tax, with no inflation. Your real costs depend on your deck, how you maintain it and who does the work.</p>'
    box.querySelector('[data-pi-c-area]').addEventListener('change', function (e) { S.area = Math.max(40, Math.min(2000, parseInt(e.target.value, 10) || 300)); renderCost(box) })
    box.querySelectorAll('[data-pi-c-y]').forEach(function (b) { b.addEventListener('click', function () { S.years = +b.getAttribute('data-pi-c-y'); renderCost(box) }) })
    box.querySelector('[data-pi-c-r]').addEventListener('change', function (e) { S.replace = e.target.checked; renderCost(box) })
    box.querySelectorAll('[data-pi-a]').forEach(function (inp) { inp.addEventListener('change', function () { var p = inp.getAttribute('data-pi-a').split('.'), v = parseFloat(inp.value) || 0; assume[p[0]] = assume[p[0]] || {}; if (p[1] === 'lifespan0') assume[p[0]].lifespan = [v, Math.max(v, (assume[p[0]].lifespan || [0, 0])[1])]; else assume[p[0]][p[1]] = v; store.set('pi_cost_assume', assume); var o = box.querySelector('details.pi-assume'); renderCost(box); box.querySelector('details.pi-assume').open = !!o }) })
    box.querySelector('[data-pi-a-reset]').addEventListener('click', function () { assume = A(); store.set('pi_cost_assume', null); renderCost(box); box.querySelector('details.pi-assume').open = true })
  }
  function checklist() {
    var st = window.PI_STATE || {}, r = st.result, a = st.assessment, dk = r && r.deck
    var L = CFG.links || {}
    return [
      ['assess', 'Assess your existing deck', dk && dk.found && !dk.removed ? 'Your deck permit is about ' + dk.yearsSince + ' years old. Walk the boards, railings, stairs and posts.' : 'Check boards, railings, stairs, posts and the connection to the house.', a ? 'Done: ' + a.result.replace('_', ' ') : '<a href="#assess">Take the condition check</a>'],
      ['budget', 'Set a budget range', 'Use our calculator for a preliminary range, then add room for lighting, privacy screens or a cover.', '<a href="#pi-cost">Deck cost calculator</a>'],
      ['materials', 'Choose a material', 'Compare upfront cost against upkeep over 10 to 20 years.', '<a href="#pi-plan-cost">Cost comparison</a>'],
      ['design', 'Explore design options', 'Size, levels, stairs, railings, lighting and how you will use the space.', '<a href="' + esc(L['/gallery'] || '/gallery') + '">Our projects</a>'],
      ['permits', 'Confirm permit requirements', (r && r.region === 'QC') ? 'Check the rules with your municipality (Gatineau or Cantley).' : 'In Ottawa, height above ground and whether the deck is attached decide if you need a permit.', (r && r.region === 'QC') ? '' : '<a href="https://ottawa.ca/en/planning-development-and-construction/building-and-renovating/do-i-need-building-permit/decks" target="_blank" rel="noopener">City of Ottawa: decks</a> · <a href="' + esc(L['/post/deck-permit-ottawa'] || '/post/deck-permit-ottawa') + '">Our permit guide</a>'],
      ['locates', 'Call before you dig', 'Footings need underground utility locates before digging. Your contractor usually arranges this.', '<a href="https://www.ontarioonecall.ca/" target="_blank" rel="noopener">Ontario One Call</a>'],
      ['pro', 'Get a professional assessment', 'An on-site look at the frame, footings and connections tells you whether to repair, resurface or replace.', '<a href="#estimate">Request an assessment</a>'],
      ['timeline', 'Plan your timeline', 'Design and permits take time before a spring or summer build. Planning over the winter keeps your preferred start date open.', ''],
      ['estimate', 'Request your complimentary estimate', 'Measurements, a detailed estimate, a 2D layout and 3D renderings.', '<a href="#estimate">Get your free estimate</a>'],
    ]
  }
  function renderChecklist(box) {
    var done = store.get('pi_checklist') || {}
    box.innerHTML = '<ol class="pi-check">' + checklist().map(function (c) { return '<li class="' + (done[c[0]] ? 'done' : '') + '"><label><input type="checkbox" data-pi-ck="' + c[0] + '" ' + (done[c[0]] ? 'checked' : '') + '><span><b>' + esc(c[1]) + '</b><small>' + esc(c[2]) + '</small></span></label>' + (c[3] ? '<em>' + c[3] + '</em>' : '') + '</li>' }).join('') + '</ol><p class="pi-small">Your ticks are saved in this browser only.</p>'
    box.querySelectorAll('[data-pi-ck]').forEach(function (i) { i.addEventListener('change', function () { done[i.getAttribute('data-pi-ck')] = i.checked; store.set('pi_checklist', done); i.closest('li').classList.toggle('done', i.checked) }) })
  }
  var boxes = {}
  function refresh() {
    if (boxes.care) renderCare(boxes.care)
    if (boxes.cost) renderCost(boxes.cost)
    if (boxes.check) renderChecklist(boxes.check)
    var rb = d.querySelector('[data-pi-recs]'); if (rb && window.PI_STATE && window.PI_STATE.result) rb.innerHTML = recsHtml(window.PI_STATE.result, planState())
  }
  function planState() { var st = window.PI_STATE || {}, si = S.facing ? sunInfo() : null; return { assessment: st.assessment, facing: S.facing, sun: si ? { summerYard: si.summerYard, pm: si.pm } : null } }
  function init() {
    boxes.sun = d.querySelector('[data-pi-plan="sun"]'); boxes.care = d.querySelector('[data-pi-plan="care"]'); boxes.cost = d.querySelector('[data-pi-plan="cost"]'); boxes.check = d.querySelector('[data-pi-plan="check"]')
    if (boxes.sun) renderSun(boxes.sun)
    refresh()
    d.addEventListener('pi:update', refresh) // fired by property-insights.js after a report, a condition check or the calculator
    var calc = d.querySelector('#pi-cost [data-calc]'); if (calc) calc.addEventListener('change', function () { setTimeout(refresh, 50) })
  }

  // ---------- printable pages ----------
  function printPages(page) {
    var si = sunInfo(), m = currentMat(), a = assume[m] || {}, area = S.area || calcArea(), rows = MAT_ORDER.map(function (k) { return costRow(k, area, S.years, S.replace) })
    var ar = window.PI_STATE && window.PI_STATE.result && window.PI_STATE.result.area
    var sunT = '<table class="pr-tl">' + si.sol.map(function (s) { return '<tr><td class="y">' + esc(s.label) + '</td><td>Sunrise ' + fmt(s.rise.t) + ' (' + compass(s.rise.az) + ') · Sunset ' + fmt(s.set.t) + ' (' + compass(s.set.az) + ') · ' + s.daylight.toFixed(1) + ' h daylight' + (si.f != null ? ' · about ' + s.yardHours.toFixed(1) + ' h on the yard side' : '') + '</td></tr>' }).join('') + '</table>'
    var adv = si.f != null ? sunAdvice(si.sol, si.f, si.g.lat, si.g.lon).map(function (x) { return '<li><b>' + esc(x[0]) + '.</b> ' + esc(x[1]) + '</li>' }).join('') : ''
    return page('<h2>Sun and orientation</h2><div class="pr-sun">' + compassSvg(si.sol, si.f) + '<div>' + (S.facing ? '<p>Backyard faces <b>' + DIR_NAME[S.facing] + '</b>.</p>' : '<p>Backyard direction not chosen.</p>') + sunT + (adv ? '<ul>' + adv + '</ul>' : '') + '</div></div><p class="pr-muted">Calculated sun positions for ' + esc(si.g.name || 'Ottawa') + ' on clear days. Geometry only: trees, buildings, fences and rooflines are not included.</p>' +
      '<h2>Lifespan and maintenance: ' + MAT_LABEL[m] + '</h2><p><b>Typical lifespan range:</b> ' + (a.lifespan ? a.lifespan[0] + ' to ' + a.lifespan[1] + ' years' : 'varies') + '. ' + esc(a.lifespanNote || '') + '</p><ul>' + CARE[m].map(function (t) { return '<li>' + esc(t) + '</li>' }).join('') + '</ul><div class="pr-grid">' + CALENDAR.map(function (c) { return '<div><b>' + c[0] + '</b><p>' + esc(c[1]) + '</p></div>' }).join('') + '</div><p><b>Warning signs:</b> ' + WARN.map(esc).join('; ') + '.</p><p class="pr-muted">General guidance only. Not a structural certification or a prediction of remaining life.</p>') +
      page('<h2>' + S.years + '-year cost of ownership (illustrative)</h2><p class="pr-muted">' + area + ' sq ft deck, today’s prices before tax, boards and frame only. Assumptions are editable on the Property Insights page.</p><table class="pr-mat"><tr><td><b>Material</b></td><td><b>Build</b></td><td><b>Staining and sealing</b></td><td><b>Cleaning and repairs</b></td><td><b>Re-deck</b></td><td><b>Total</b></td></tr>' + rows.map(function (r) { return '<tr><td><b>' + MAT_LABEL[r.id] + '</b></td><td>' + money(r.initial) + '</td><td>' + money(r.seal) + '</td><td>' + money(r.clean + r.repairs) + '</td><td>' + (r.repl ? money(r.repl) : '-') + '</td><td><b>' + money(r.total) + '</b></td></tr>' }).join('') + '</table>' +
      (ar ? '<h2>Outdoor living in ' + esc(ar.name) + '</h2><p>' + ar.properties.toLocaleString('en-CA') + ' homes with recorded permits · ' + ar.deckPermits.toLocaleString('en-CA') + ' deck permits · ' + ar.poolPermits.toLocaleString('en-CA') + ' pool and hot tub permits · ' + ar.additionPermits.toLocaleString('en-CA') + ' addition permits.</p><p class="pr-muted">Area totals from the records we have. No individual properties.</p>' : '') +
      '<h2>Your project checklist</h2><ol class="pr-steps">' + checklist().map(function (c) { return '<li><b>' + esc(c[1]) + '.</b> ' + esc(c[2]) + '</li>' }).join('') + '</ol><p class="pr-muted">City of Ottawa deck permit information: ottawa.ca (search “decks building permit”). Call before you dig: ontarioonecall.ca.</p>')
  }

  window.PIPlan = { init: init, recsHtml: function (r) { return recsHtml(r, planState()) }, areaHtml: areaHtml, deckDetailsHtml: deckDetailsHtml, printPages: printPages, refresh: refresh }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init()
})()
