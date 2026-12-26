// Ottawa Deck Pro form handler: estimate leads + $2,500 offer email list, sent through Brevo.
// Env: BREVO_API_KEY (required), BREVO_LIST_ID, LEAD_TO, MAIL_FROM, API_PORT, ODP_CRM_API_KEY + ODP_CRM_URL (see crm-leads.mjs),
// LEADS_DIR (folder on a Railway volume for the lead backup), LEADS_KEY (password for /api/leads.csv)
import http from 'node:http'
import crypto from 'node:crypto'
import * as crm from './crm-leads.mjs'
import * as property from './property.mjs' // Property Insights (/api/property/*): separate module, no shared lead or tracking code
import * as rentals from './rentals.mjs' // Rentals storefront (/rentals pages, /api/rentals/*): reads the ODP CRM, never shares deck lead code
import fs from 'node:fs'

// residential consultation model + lead source options: one file shared with the website (content/collections/consultation.json)
const CONSULT = (() => { for (const f of ['./consultation.json', '../content/collections/consultation.json']) { try { return JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')) } catch {} } console.error('consultation.json not found'); return { appliesTo: ['Deck', 'Railing', 'Backyard Makeover', '3D Design'], leadSources: [] } })()

// accepts a plain xkeysib- key, or the base64 {"api_key": ...} form Brevo shows for MCP
function readKey(raw) {
  raw = String(raw || '').trim()
  if (!raw || raw.startsWith('xkeysib-')) return raw
  try { const j = JSON.parse(Buffer.from(raw, 'base64').toString('utf8')); if (j && j.api_key) return String(j.api_key) } catch {}
  return raw
}
const KEY = readKey(process.env.BREVO_API_KEY)
const LIST_ID = Number(process.env.BREVO_LIST_ID || 0)
const LEAD_TO = (process.env.LEAD_TO || 'hello@ottawadeckpro.ca').split(',').map((s) => s.trim()).filter(Boolean)
const FROM = { name: 'Ottawa Deck Pro', email: process.env.MAIL_FROM || 'hello@ottawadeckpro.ca' }
const BREVO = process.env.BREVO_BASE || 'https://api.brevo.com/v3'
const PORT = Number(process.env.API_PORT || 3001)
const MAX_BODY = 25 * 1024 * 1024
const MAX_ATTACH = 15 * 1024 * 1024
const CAREERS_TO = (process.env.CAREERS_TO || 'charbel@ottawadeckpro.ca').split(',').map((s) => s.trim()).filter(Boolean) // job applications (owner, Dec 26 2026)
const PHONE = '613-639-1744'
const SITE = 'https://www.ottawadeckpro.ca'
// winter price lock ends March 1, 2027 00:00 Toronto time (same date as src/site.ts PRICE_LOCK_UNTIL)
const lockOn = () => Date.now() < Date.parse('2027-03-01T05:00:00Z')

// lead backup: every valid inquiry is written to LEADS_DIR/leads.jsonl BEFORE the email is sent, then its email result is
// appended, so a lead survives an email outage, a spam folder or a deleted email. Off until LEADS_DIR is set.
const LEADS_DIR = process.env.LEADS_DIR || ''
const LEADS_KEY = process.env.LEADS_KEY || ''
const LEADS_FILE = LEADS_DIR ? LEADS_DIR.replace(/\/+$/, '') + '/leads.jsonl' : ''
function saveLead(rec) {
  if (!LEADS_FILE) return false
  try { fs.mkdirSync(LEADS_DIR, { recursive: true }); fs.appendFileSync(LEADS_FILE, JSON.stringify(rec) + '\n'); return true }
  catch (e) { console.error('lead backup failed', e.message); return false }
}
const LEAD_COLS = ['received_at', 'email_status', 'email_error', 'name', 'email', 'phone', 'area', 'company', 'service', 'propertyType', 'units', 'size', 'material', 'timeline', 'budget', 'capacity', 'contact_method', 'lead_source', 'message', 'selections', 'files', 'page', 'category', 'ip', 'attribution', 'id']
function leadsCsv() {
  const byId = new Map()
  let lines = []; try { lines = fs.readFileSync(LEADS_FILE, 'utf8').split('\n') } catch {}
  for (const l of lines) { if (!l.trim()) continue; let r; try { r = JSON.parse(l) } catch { continue }
    if (r.type === 'lead') byId.set(r.id, { ...r, email_status: 'pending' })
    else if (r.type === 'email' && byId.has(r.id)) Object.assign(byId.get(r.id), { email_status: r.status, email_error: r.error || '' }) }
  const cell = (v) => { v = typeof v === 'object' && v ? JSON.stringify(v) : String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"' }
  return '\ufeff' + [LEAD_COLS.join(','), ...[...byId.values()].reverse().map((r) => LEAD_COLS.map((c) => cell(r[c])).join(','))].join('\r\n') + '\r\n'
}
const sameKey = (a, b) => { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b) }

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const clean = (s, n = 2000) => String(s ?? '').trim().slice(0, n)
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)

// simple per-IP rate limit: 8 submissions per 10 minutes
let lastError = null
// signed one-click unsubscribe links (secret derived from the API key, no extra setup)
const SECRET = crypto.createHash('sha256').update('odp-unsub:' + KEY).digest()
const unsubToken = (email) => crypto.createHmac('sha256', SECRET).update(email.toLowerCase()).digest('hex').slice(0, 32)
const unsubUrl = (base, email) => `${base}/api/unsubscribe?e=${encodeURIComponent(email)}&t=${unsubToken(email)}`
function page(title, msg, back = true) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} | Ottawa Deck Pro</title></head>
<body style="margin:0;background:#EFEBE2;font-family:Inter,Helvetica,Arial,sans-serif;color:#20252A;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:20px">
<div style="max-width:460px;background:#fff;border-radius:22px;padding:36px 30px;text-align:center">
<img src="/img/email/ottawa-deck-pro-logo-email.png" width="64" height="64" alt="Ottawa Deck Pro">
<h1 style="font-size:26px;margin:18px 0 10px">${esc(title)}</h1><p style="font-size:15px;line-height:1.6;color:#5a5f5c;margin:0 0 22px">${msg}</p>
${back ? `<a href="/" style="display:inline-block;background:#7CBC42;color:#121614;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:999px">Back to ottawadeckpro.ca</a>` : ''}</div></body></html>`
}
async function unsubscribe(email) {
  const r = await fetch(`${BREVO}/contacts/${encodeURIComponent(email)}`, { method: 'PUT', headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ emailBlacklisted: true, ...(LIST_ID ? { unlinkListIds: [LIST_ID] } : {}) }) })
  if (!r.ok && r.status !== 404) throw new Error(`Brevo unsubscribe ${r.status}: ${(await r.text()).slice(0, 200)}`)
  console.log('unsubscribed')
}
const hits = new Map()
function limited(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 600000)
  list.push(now); hits.set(ip, list)
  if (hits.size > 5000) hits.clear()
  return list.length > 8
}

async function brevo(path, body) {
  const r = await fetch(BREVO + path, { method: 'POST', headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body) })
  if (!r.ok && !(path === '/contacts' && r.status === 204)) throw new Error(`Brevo ${path} ${r.status}: ${(await r.text()).slice(0, 300)}`)
}

function shell(title, inner) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#F4F1EA;font-family:Inter,Helvetica,Arial,sans-serif;color:#20252A">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F1EA;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td style="background:#121614;padding:22px 28px;color:#F4F1EA">
<div style="font-size:16px;font-weight:800;letter-spacing:.14em">OTTAWA DECK PRO</div>
<div style="font-size:10px;letter-spacing:.3em;color:#9fa39f;margin-top:4px">OUTDOOR LIVING. ELEVATED.</div></td></tr>
<tr><td style="padding:28px">
<div style="font-size:24px;font-weight:800;line-height:1.2;margin-bottom:14px">${title}</div>
${inner}
</td></tr>
<tr><td style="padding:18px 28px;background:#F4F1EA;font-size:12px;color:#6b6f6c;line-height:1.6">
Ottawa Deck Pro · 6930 Fallowfield Road, Ottawa, ON · ${PHONE} · <a href="${SITE}" style="color:#4f7d2a">ottawadeckpro.ca</a></td></tr>
</table></td></tr></table></body></html>`
}
const rows = (pairs) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px">${pairs
  .filter(([, v]) => v)
  .map(([k, v]) => `<tr><td style="padding:9px 12px 9px 0;border-bottom:1px solid #eee;color:#6b6f6c;width:150px;vertical-align:top">${esc(k)}</td><td style="padding:9px 0;border-bottom:1px solid #eee;font-weight:600">${esc(v).replace(/\n/g, '<br>')}</td></tr>`)
  .join('')}</table>`
const btn = (href, label) => `<a href="${href}" style="display:inline-block;background:#7CBC42;color:#121614;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:999px;margin-top:20px">${label}</a>`


// warm confirmation the customer gets after the estimate form
function welcomeEmail({ first, service, area, base, consult = false }) {
  const img = (f) => `${base}/img/email/${f}`
  const font = "font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif"
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#EFEBE2;${font};color:#20252A">
<div style="display:none;max-height:0;overflow:hidden">We'll be in touch within 24 hours. In the meantime, here's a look at what we build.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EFEBE2"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:22px;overflow:hidden">
  <tr><td align="center" style="padding:26px 24px 18px">
    <img src="${img('ottawa-deck-pro-logo-email.png')}" width="64" height="64" alt="Ottawa Deck Pro" style="display:block;border:0">
  </td></tr>
  <tr><td style="padding:0 18px">
    <img src="${img('ottawa-deck-pro-team-email.jpg')}" width="564" alt="The Ottawa Deck Pro team" style="display:block;width:100%;height:auto;border:0;border-radius:16px">
  </td></tr>
  <tr><td align="center" style="padding:30px 32px 6px">
    <div style="font-size:13px;font-weight:700;letter-spacing:.22em;color:#5C8F31;text-transform:uppercase">Request received</div>
    <div style="font-size:32px;line-height:1.15;font-weight:800;margin-top:10px;letter-spacing:-.01em">Thanks, ${esc(first)}!<br>We'll be in touch<br>within <span style="color:#5C8F31">24 hours</span>.</div>
    <div style="font-size:16px;line-height:1.6;color:#5a5f5c;margin-top:14px">The crew is already excited about your ${esc(service.toLowerCase())} project${area ? ' in ' + esc(area) : ''}.</div>
  </td></tr>
  <tr><td style="padding:28px 18px 6px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td width="50%" style="padding:0 6px 0 0;vertical-align:top">
        <img src="${img('3d-deck-design-covered-balcony-email.jpg')}" width="276" alt="3D design of a composite deck under a covered balcony" style="display:block;width:100%;height:auto;border:0;border-radius:14px">
        <div style="font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#8a8f8b;padding-top:9px;text-align:center">The 3D design</div>
      </td>
      <td width="50%" style="padding:0 0 0 6px;vertical-align:top">
        <img src="${img('built-deck-covered-balcony-email.jpg')}" width="276" alt="The same deck built by Ottawa Deck Pro" style="display:block;width:100%;height:auto;border:0;border-radius:14px">
        <div style="font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#5C8F31;padding-top:9px;text-align:center">Built by our crew</div>
      </td>
    </tr></table>
  </td></tr>
  <tr><td align="center" style="padding:14px 32px 0">
    <div style="font-size:15px;line-height:1.6;color:#5a5f5c">Same project, idea to backyard. Yours is next.</div>
  </td></tr>${consult ? `
  <tr><td style="padding:26px 24px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2F7EC;border-radius:16px"><tr><td style="padding:22px 22px 20px">
      <div style="font-size:12px;font-weight:700;letter-spacing:.2em;color:#5C8F31;text-transform:uppercase">Here's what happens next</div>
      <div style="font-size:15px;line-height:1.6;color:#3f4542;margin-top:10px">Our team will be in touch to discuss your vision, explore your options and help you set a <b>preliminary project budget</b>.</div>
      <div style="font-size:15px;line-height:1.6;color:#3f4542;margin-top:10px">From there, we'll guide you through our <b style="color:#3d6420">complimentary professional design and planning process</b>, including a detailed estimate, a custom 2D layout and realistic 3D renderings.</div>
      <div style="font-size:15px;line-height:1.6;color:#3f4542;margin-top:10px">We're looking forward to bringing your outdoor space to life!</div>
    </td></tr></table>
  </td></tr>` : ''}
  <tr><td align="center" style="padding:26px 32px 34px">
    <a href="${SITE}/gallery" style="display:inline-block;background:#7CBC42;color:#121614;font-weight:700;font-size:15px;text-decoration:none;padding:14px 26px;border-radius:999px">See more of our work</a>
    <div style="font-size:14px;color:#5a5f5c;margin-top:16px">Can't wait? Call or text <a href="tel:6136391744" style="color:#20252A;font-weight:700;text-decoration:none">${PHONE}</a></div>
  </td></tr>
  <tr><td style="padding:22px 32px;background:#121614;color:#cfd2cf;font-size:13px;line-height:1.6" align="center">
    <div style="color:#ffffff;font-weight:700;font-size:14px">Mike, Elie, Sami and the whole crew</div>
    <div style="color:#9fa39f">(plus Ivy, our unofficial site inspector)</div>
    <div style="margin-top:12px;font-size:12px;color:#8a8f8b">Ottawa Deck Pro · 6930 Fallowfield Road, Ottawa, ON · <a href="${SITE}" style="color:#9ccf6c">ottawadeckpro.ca</a></div>
  </td></tr>
</table>
</td></tr></table></body></html>`
}

async function readForm(req) {
  const len = Number(req.headers['content-length'] || 0)
  if (len > MAX_BODY) throw Object.assign(new Error('too large'), { status: 413 })
  const request = new Request('http://local' + req.url, { method: 'POST', headers: req.headers, body: req, duplex: 'half' })
  return request.formData()
}

// marketing attribution captured by the website (first visit and most recent visit), shown to the office only
const ATTR_KEY = /^(category|submit_page|submitted_at|calculator_(used|page|selections|price)|(first|last)_(at|landing|referrer|utm_source|utm_medium|utm_campaign|utm_content|utm_term|gclid|gbraid|wbraid|fbclid))$/
const ATTR_LABEL = { at: 'Date', landing: 'Landing page', referrer: 'Referring website', utm_source: 'UTM source', utm_medium: 'UTM medium', utm_campaign: 'UTM campaign', utm_content: 'UTM content', utm_term: 'UTM term', gclid: 'Google click ID (GCLID)', gbraid: 'GBRAID', wbraid: 'WBRAID', fbclid: 'Meta click ID (FBCLID)' }
const when = (iso) => { const d = new Date(iso); return isNaN(d) ? iso : d.toLocaleString('en-CA', { timeZone: 'America/Toronto', dateStyle: 'medium', timeStyle: 'short' }) }
function attributionHtml(a, category, consult) {
  const touch = (w) => Object.entries(ATTR_LABEL).map(([k, l]) => [l, k === 'at' && a[`${w}_${k}`] ? when(a[`${w}_${k}`]) : a[`${w}_${k}`] || '']).filter(([, v]) => v)
  const first = touch('first'), last = touch('last')
  const block = (title, pairs, note = '') => `<div style="margin:26px 0 6px;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#5C8F31">${title}</div>${pairs.length ? rows(pairs) : `<p style="margin:0;font-size:14px;color:#8a8f8b">${note || 'Not available'}</p>`}`
  return block('Inquiry', [['Category', category ? category[0].toUpperCase() + category.slice(1) : ''], ['Sent from page', a.submit_page || ''], ['Sent at', when(new Date().toISOString())]].filter(([, v]) => v)) +
    block('First visit', first, 'No first-visit data (privacy settings or a direct visit)') +
    block('Most recent visit', last, 'Same as first visit') +
    block('Deck calculator', a.calculator_price ? [['Used', a.calculator_used || 'yes'], ['On page', a.calculator_page || ''], ['Selections', a.calculator_selections || ''], ['Preliminary price shown', a.calculator_price]].filter(([, v]) => v) : [], 'Not used before this inquiry')
}

// opts (Property Insights estimate only): source = lead source set by the server, consult = residential consultation copy,
// notes = extra lines for the lead email and backup, crm = { service, address, details } overrides for the CRM lead.
async function lead(fd, ip, base, opts = {}) {
  const f = (k, n) => clean(fd.get(k), n)
  const name = f('name', 120), email = f('email', 200), phone = f('phone', 40), area = f('area', 120), company = f('company', 160), propertyType = f('propertyType', 80)
  // commercial form has no service field: the property type stands in for it
  const service = f('service', 80) || (propertyType ? `Commercial: ${propertyType}` : '')
  if (!name || !isEmail(email) || phone.replace(/\D/g, '').length < 10 || !area || !service) return { status: 400, error: 'Please fill in the required fields.' }
  // "How did you hear about us?" is required; kept separate from the automatic campaign attribution below
  const leadSource = opts.source || f('lead_source', 60)
  if (!opts.source && (!leadSource || (CONSULT.leadSources?.length && !CONSULT.leadSources.includes(leadSource)))) return { status: 400, error: 'Please tell us how you heard about us.' }
  const leadSourceOther = leadSource === 'Other' ? f('lead_source_other', 120) : ''
  const category = ['residential', 'commercial', 'wellness'].includes(f('form', 20)) ? f('form', 20) : ''
  const consult = opts.consult ?? (category === 'residential' && CONSULT.appliesTo.includes(service))
  const attr = {}
  try { const a = JSON.parse(f('attribution', 6000) || '{}'); for (const [k, v] of Object.entries(a)) if (ATTR_KEY.test(k) && v != null && v !== '') attr[k] = clean(v, 220) } catch {}
  let selections = ''
  try { const s = JSON.parse(f('selections', 4000) || 'null'); if (s && typeof s === 'object') selections = Object.entries(s).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n') } catch { selections = f('selections', 4000) }
  const attachment = []; let total = 0, skipped = 0
  for (const key of ['photos', 'documents']) for (const file of fd.getAll(key)) {
    if (!file || typeof file === 'string' || !file.size) continue
    if (total + file.size > MAX_ATTACH) { skipped++; continue }
    total += file.size
    attachment.push({ name: clean(file.name, 120).replace(/[^\w.\- ]/g, '_') || 'file', content: Buffer.from(await file.arrayBuffer()).toString('base64') })
  }
  const pairs = [['Name', name], ['Email', email], ['Phone', phone], ['Best way to reach', f('contact_method', 20)], ['How they heard about us', leadSource + (leadSourceOther ? `: ${leadSourceOther}` : '')], ['Company', company], ['Location', area], ['Service', service], ['Property type', propertyType], ['Units', f('units', 80)], ['Size', f('size', 120)], ['Material', f('material', 120)], ['Timeline', f('timeline', 120)], ['Budget', f('budget', 120)], ['Capacity', f('capacity', 80)], ['Selections', selections], ['Message', f('message', 4000)], ['Files', attachment.length ? `${attachment.length} attached` + (skipped ? `, ${skipped} too large to attach` : '') : skipped ? `${skipped} too large to attach` : ''], ['Page', f('page', 200)]]
  if (opts.notes) pairs.push(['Property Insights', opts.notes])
  const id = Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex')
  const keep = Object.fromEntries(['units', 'size', 'material', 'timeline', 'budget', 'capacity', 'contact_method', 'page'].map((k) => [k, f(k, k === 'page' ? 200 : 120)]))
  saveLead({ type: 'lead', id, received_at: new Date().toISOString(), name, email, phone, area, company, service, propertyType, ...keep, lead_source: leadSource + (leadSourceOther ? ': ' + leadSourceOther : ''), message: f('message', 4000) + (opts.notes ? (f('message', 4000) ? '\n\n' : '') + opts.notes : ''), selections, files: attachment.length + skipped, category, ip, attribution: attr })
  try {
  // opts.notify replaces the normal lead email with one team email (Property Insights: the ESTIMATE REQUEST alert); same failure handling
  if (opts.notify) await opts.notify({ attachment, skipped })
  else await brevo('/smtp/email', {
    sender: FROM, to: LEAD_TO.map((email) => ({ email })), replyTo: { email, name },
    subject: `New estimate request: ${name}, ${service}, ${area}`,
    htmlContent: shell('New estimate request', `<p style="margin:0 0 16px;font-size:15px;color:#4a4f4c">Reply to this email to answer ${esc(name)} directly.</p>${rows(pairs)}${btn(`tel:${phone.replace(/[^\d+]/g, '')}`, `Call ${esc(name.split(' ')[0])}`)}${attributionHtml(attr, category, consult)}`),
    ...(attachment.length ? { attachment } : {}),
    tags: ['website-lead'],
  })
  } catch (e) { saveLead({ type: 'email', id, status: 'failed', error: String(e.message).replace(/xkeysib-[\w-]+/g, '[key]').slice(0, 200) }); throw e }
  saveLead({ type: 'email', id, status: 'sent' })
  // confirmation to the customer (a failure here never loses the lead)
  brevo('/smtp/email', {
    sender: FROM, to: [{ email, name }], replyTo: { email: LEAD_TO[0], name: 'Ottawa Deck Pro' },
    subject: `Thanks ${name.split(' ')[0]}, we'll be in touch within 24 hours`,
    htmlContent: welcomeEmail({ first: name.split(' ')[0], service: f('service', 80) || (propertyType && propertyType !== 'Other' ? propertyType : 'commercial'), area, base, consult }),
    tags: ['lead-confirmation'],
  }).catch((e) => console.error('confirmation failed', e.message))
  console.log('lead sent', ip, service, area, '| source:', leadSource, '| first landing:', attr.first_landing || '-', '| utm:', attr.last_utm_source || attr.first_utm_source || '-')
  // save the lead in the ODP CRM; runs after the lead email is safe, and a failure only sends the office a heads-up
  const notesText = opts.notes || ''
  const msg = [f('message', 4000), notesText].filter(Boolean).join('\n\n')
  const place = opts.crm?.address || area
  const postal = (place.match(/[A-Z]\d[A-Z] ?\d[A-Z]\d/i) || [''])[0].toUpperCase()
  const calc = Object.fromEntries(['calculator_price', 'calculator_selections', 'calculator_page'].filter((k) => attr[k]).map((k) => [k, attr[k]]))
  const tracking = Object.fromEntries(Object.entries(attr).filter(([k]) => /utm_|landing|referrer|gclid|fbclid/.test(k)))
  const details = Object.fromEntries(Object.entries({ form: category, company, property_type: propertyType, ...keep, selections, files: attachment.length + skipped || '', ...(opts.crm?.details || {}), ...calc, ...(Object.keys(tracking).length ? { tracking } : {}) }).filter(([, v]) => v !== '' && v != null))
  const crmLead = { name, email, phone, address: opts.crm?.address || '', city: opts.crm?.address ? '' : area, postal_code: postal, service: opts.crm?.service || service, message: msg, heard_about: leadSource + (leadSourceOther ? ': ' + leadSourceOther : ''), details, external_id: id }
  if (crm.configured()) crm.saveLead(crmLead).then((r) => { saveLead({ type: 'crm', id, status: 'saved', number: r.number, repeat: r.repeat }); console.log('crm lead', r.repeat ? 'already saved' : 'created', r.number ?? '') }).catch((e) => {
    crm.state.lastError = { at: new Date().toISOString(), msg: String(e.message).slice(0, 300) }
    saveLead({ type: 'crm', id, status: 'failed', error: String(e.message).slice(0, 200) })
    console.error('crm lead failed', e.message)
    brevo('/smtp/email', { sender: FROM, to: LEAD_TO.map((email) => ({ email })), replyTo: { email, name }, subject: `Not saved in the CRM: ${name}`, htmlContent: shell('Add this lead to the CRM by hand', `<p style="margin:0 0 16px;font-size:15px;color:#4a4f4c">The estimate request came through and the email above it was sent, but the CRM didn't accept the lead. Reason: ${esc(e.message)}</p>${rows([['Name', name], ['Email', email], ['Phone', phone], ['Address', place], ['Service', crmLead.service], ['How they heard about us', crmLead.heard_about], ['Message', msg], ['Reference', id]])}`), tags: ['crm-failed'] }).catch(() => {})
  })
  else console.warn('crm lead skipped: ODP_CRM_API_KEY not set')
  return { status: 200 }
}

// /careers applications: one email to CAREERS_TO with the resume and photos, plus a short note to the applicant.
// Never saved as a customer lead, never sent to the CRM, Brevo lists or ad conversions.
const SALES = 'Sales / Estimating', CARP = 'Deck Carpenter', LAB = 'Labourer / Helper', MEDIA = 'Content Creator'
const ROLES = [SALES, CARP, LAB, MEDIA]
async function careers(fd) {
  const f = (k, n = 200) => clean(fd.get(k), n)
  const roles = fd.getAll('roles').map((r) => clean(r, 40)).filter((r) => ROLES.includes(r))
  const name = f('name', 120), email = f('email'), phone = f('phone', 40), area = f('area', 120)
  if (!roles.length || !name || !isEmail(email) || phone.replace(/\D/g, '').length < 10 || !area) return { status: 400, error: 'Please fill in the required fields.' }
  const yn = (k) => (['Yes', 'No'].includes(f(k, 3)) ? f(k, 3) : '')
  const attachment = []; let total = 0, skipped = 0
  const add = async (file, ok) => {
    if (!file || typeof file === 'string' || !file.size) return
    if (!ok(file) || total + file.size > MAX_ATTACH) { skipped++; return }
    total += file.size
    attachment.push({ name: clean(file.name, 120).replace(/[^\w.\- ]/g, '_') || 'file', content: Buffer.from(await file.arrayBuffer()).toString('base64') })
  }
  await add(fd.get('resume'), (x) => /\.(pdf|docx?)$/i.test(x.name) && x.size <= 10 * 1024 * 1024)
  for (const p of fd.getAll('photos').slice(0, 6)) await add(p, (x) => /\.(jpe?g|png|webp|heic)$/i.test(x.name) || /^image\//.test(x.type))
  const has = (...r) => r.some((x) => roles.includes(x)), pick = (k, list) => (list.includes(f(k, 40)) ? f(k, 40) : '')
  const pairs = [['Role', roles.join(', ')], ['Name', name], ['Phone', phone], ['Email', email], ['Lives in', area],
    ...(has(SALES, CARP, LAB) ? [['Experience', f('experience', 40)]] : []), ...(has(SALES, CARP) ? [['Composite or PVC experience', f('composite', 40)]] : []), ...(has(CARP) ? [['Strongest at', pick('strength', ['Framing', 'Finishing', 'Both'])]] : []),
    ['Looking for', f('availability', 40)], ['Pay expectation', f('pay', 80)], ['Can start', f('start', 80)],
    ['Comfortable speaking English', yn('english')], ['Works well on a team', yn('team')], ['Driver’s licence', yn('licence')], ['Own way to job sites', yn('transport')], ['Legally able to work in Canada', yn('eligible')],
    ...(has(CARP, LAB) ? [['Working at Heights certificate', yn('heights')], ['Own safety boots', yn('boots')]] : []), ...(has(CARP) ? [['Own carpentry tools', yn('tools')], ['Has led a crew or run a site', yn('lead')]] : []),
    ...(has(SALES) ? [['Sales or quoting experience', f('sales_experience', 1000)], ['Plans or design software', f('software', 200)]] : []),
    ...(has(MEDIA) ? [['Link to their work', f('portfolio', 300)], ['Shoots and edits with', f('editing', 200)], ['Can film on job sites', yn('onsite')]] : []),
    ['About them', f('about', 3000)], ['Files', attachment.length ? `${attachment.length} attached` + (skipped ? `, ${skipped} skipped (wrong type or too large)` : '') : skipped ? `${skipped} skipped (wrong type or too large)` : 'None']].filter(([, v]) => v)
  try { await brevo('/smtp/email', { sender: FROM, to: CAREERS_TO.map((e) => ({ email: e })), replyTo: { email, name }, subject: `Job application: ${roles.join(', ')}: ${name}`, htmlContent: shell('New job application', rows(pairs) + '<p style="margin:18px 0 0;font-size:13px;color:#8a8f8b">Keep applications for 12 months, then delete them (as the careers page tells applicants).</p>'), ...(attachment.length ? { attachment } : {}), tags: ['careers'] }) } catch (e) { console.error('careers email failed', e.message); lastError = { at: new Date().toISOString(), msg: String(e.message).slice(0, 300) }; return { status: 502, error: 'Something went wrong. Please call or text ' + PHONE + '.' } }
  brevo('/smtp/email', { sender: FROM, to: [{ email, name }], replyTo: { email: CAREERS_TO[0] }, subject: 'We got your application', htmlContent: shell(`Thanks, ${esc(name.split(' ')[0])}`, `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#3f4542">Thanks for applying to Ottawa Deck Pro (${esc(roles.join(', '))}). We read every application and will be in touch soon.</p><p style="margin:0;font-size:15px;line-height:1.6;color:#3f4542">Questions? Call or text <a href="tel:6136391744" style="color:#20252A;font-weight:700">${PHONE}</a>.</p>`), tags: ['careers-confirmation'] }).catch(() => {})
  return { status: 200 }
}

async function subscribe(fd, ip, base = SITE) {
  const email = clean(fd.get('email'), 200), first = clean(fd.get('first_name'), 80)
  if (!isEmail(email)) return { status: 400, error: 'Enter a valid email address.' }
  if (clean(fd.get('consent'), 10) !== 'yes') return { status: 400, error: 'Please tick the box to agree to receive our emails.' }
  const consent = `${clean(fd.get('consent_text'), 400)} | at ${clean(fd.get('consent_at'), 40) || new Date().toISOString()} | ip ${ip} | ${clean(fd.get('source'), 40)} ${clean(fd.get('page'), 200)}`
  if (LIST_ID) {
    await brevo('/contacts', { email, updateEnabled: true, listIds: [LIST_ID], attributes: { ...(first ? { FIRSTNAME: first } : {}) } })
  }
  brevo('/smtp/email', {
    sender: FROM, to: [{ email, ...(first ? { name: first } : {}) }],
    subject: 'Your $2,500 backyard makeover offer is saved',
    htmlContent: shell(`You're on the list${first ? ', ' + esc(first) : ''}.`, `<p style="font-size:15px;line-height:1.6;margin:0 0 12px">Your <b>$2,500 off</b> offer is saved to this email address. Mention it when you book your consultation and we'll apply it to your project.</p>${lockOn() ? `
<p style="font-size:15px;line-height:1.6;margin:0 0 12px"><b>Winter price lock:</b> everyone who signs by February 28, 2027 locks in 2026 pricing for a build that starts by June 30, 2027. Signed projects of $40,000 or more before tax also get $2,500 off, one per household, credited on the final invoice.</p>` : ''}
<p style="font-size:13px;line-height:1.6;color:#6b6f6c;margin:0 0 12px"><b>Offer conditions:</b> valid on new projects with a signed contract of $40,000 or more, before tax. You must join the list before your contract is signed. One offer per household and property. Applied as a credit on your final invoice. No cash value.${lockOn() ? ' Can be combined with the winter price lock.' : ''} Available in Ottawa Deck Pro service areas only. Ottawa Deck Pro may change or end this offer at any time; offers already in a signed contract are honoured.</p>
<p style="font-size:12px;color:#6b6f6c;margin:0">You're receiving this because you joined our list on ottawadeckpro.ca. <a href="${unsubUrl(base, email)}" style="color:#6b6f6c">Unsubscribe</a> anytime.</p>${btn(SITE + '/contacts', 'Start planning your project')}`),
    headers: { 'List-Unsubscribe': `<${unsubUrl(base, email)}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    tags: ['offer-welcome'],
  }).catch((e) => console.error('welcome failed', e.message))
  brevo('/smtp/email', {
    sender: FROM, to: LEAD_TO.map((e) => ({ email: e })), replyTo: { email },
    subject: `New $2,500 offer signup: ${first || email}`,
    htmlContent: shell('New email list signup', rows([['Name', first], ['Email', email], ['Offer', '$2,500 off signed projects of $40,000+ before tax (one per household, credited on the final invoice)' + (lockOn() ? ' + winter price lock: sign by Feb 28, 2027, 2026 pricing for a build starting by June 30, 2027' : '')], ['Consent', consent]])),
    tags: ['offer-signup'],
  }).catch((e) => console.error('signup notice failed', e.message))
  console.log('signup', ip)
  return { status: 200 }
}

// Property Insights "Book my free estimate": the short form goes through the SAME lead() pipeline as the site's estimate form
// (lead email, customer confirmation, lead backup, CRM lead), tagged "Property Insights", with the report notes in the CRM message.
// Name, email and address are pre-filled from an opaque token; the homeowner can correct them before sending.
const ESTIMATE_SERVICE = { new: 'Deck: new', replace: 'Deck: replace', repair: 'Deck: repair or refresh', railing: 'Railing', other: 'Other' }
async function estimateRoute(req, res, send) {
  const ip = String(req.headers['x-real-ip'] || req.socket.remoteAddress || '').split(',')[0].trim().slice(0, 64)
  try {
    if (limited(ip)) return send(429, { ok: false, error: 'Too many submissions. Please call ' + PHONE + '.' })
    const fd = await readForm(req)
    if (clean(fd.get('company_website'))) return send(200, { ok: true }) // honeypot
    if (!KEY) return send(503, { ok: false, error: 'Form temporarily unavailable. Please call ' + PHONE + '.' })
    // pre-fill token first; else a private report link (shared report: deck record and link only); else the homeowner typed everything
    const ctx = property.estimateContext(clean(fd.get('t'), 1200)) || property.reportLinkContext(clean(fd.get('r'), 300))
    const first = clean(fd.get('first'), 60).replace(/[<>]/g, '') || ctx?.first || ''
    const email = clean(fd.get('email'), 200).toLowerCase() || ctx?.email || ''
    const address = clean(fd.get('address'), 160).replace(/[<>]/g, '') || ctx?.address || ''
    const phone = clean(fd.get('phone'), 40), want = clean(fd.get('want'), 20), timeframe = clean(fd.get('timeframe'), 40)
    const condition = clean(fd.get('condition'), 20), note = clean(fd.get('note'), 1000)
    if (!first || !isEmail(email) || !address || phone.replace(/\D/g, '').length < 10 || !ESTIMATE_SERVICE[want]) return send(400, { ok: false, error: 'Please fill in the required fields.' })
    const attr = (() => { try { return JSON.parse(clean(fd.get('attribution'), 6000) || '{}') } catch { return {} } })()
    const notes = property.estimateNotes({ result: ctx?.result, want, condition, timeframe, note, link: ctx?.link })
    const out = new FormData()
    for (const [k, v] of [['name', first], ['email', email], ['phone', phone], ['area', address], ['service', ESTIMATE_SERVICE[want]], ['form', 'residential'], ['timeline', timeframe], ['message', note], ['page', '/property-insights'], ['contact_method', 'Phone']]) out.set(k, v)
    out.set('attribution', JSON.stringify(Object.fromEntries(Object.entries(attr).filter(([k]) => /^(utm_source|utm_medium|utm_campaign)$/.test(k)).map(([k, v]) => ['last_' + k, v]))))
    let photos = 0
    for (const file of fd.getAll('photos')) if (file && typeof file !== 'string' && file.size) { out.append('photos', file); photos++ }
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim()
    const base = /^(www\.)?ottawadeckpro\.ca$|\.up\.railway\.app$/.test(host) ? 'https://' + host : SITE
    const notify = ({ attachment, skipped }) => property.estimateAlert({ name: first, email, phone, address, want, condition, timeframe, note, attachment, skipped, result: ctx?.result, link: ctx?.link, attribution: attr, fallback: LEAD_TO })
    const r = await lead(out, ip, base, { source: 'Property Insights', consult: want !== 'other', notes, notify, crm: { service: 'Property Insights', address, details: { wants: ESTIMATE_SERVICE[want], condition, timeframe } } })
    if (r.status !== 200) return send(r.status, { ok: false, error: r.error })
    property.estimateBrevo(email)
    console.log('property estimate request', want, ctx ? 'from report' : 'typed')
    return send(200, { ok: true })
  } catch (e) {
    console.error('property estimate error', e.message); lastError = { at: new Date().toISOString(), msg: String(e.message).replace(/xkeysib-[\w-]+/g, '[key]').slice(0, 300) }
    return send(e.status || 500, { ok: false, error: 'Something went wrong. Please call ' + PHONE + '.' })
  }
}

// "Keep getting deck tips": link in marketing emails. GET shows one button; the POST records consent. A button, not a
// one-click GET, so email security scanners that open links can't sign people up (same reason as /api/unsubscribe).
async function keepTips(req, res) {
  const html = (code, title, msg, back = true) => { res.writeHead(code, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }); res.end(page(title, msg, back)) }
  const ip = String(req.headers['x-real-ip'] || req.socket.remoteAddress || '').split(',')[0].trim().slice(0, 64)
  const t = clean(new URL(req.url, 'http://x').searchParams.get('t'), 400)
  const help = `Email <a href="mailto:hello@ottawadeckpro.ca">hello@ottawadeckpro.ca</a> and we'll add you.`
  if (!property.readOptinToken(t)) return html(400, 'Link not valid', `This link looks incomplete or has expired. ${help}`)
  if (req.method === 'POST') {
    if (limited(ip)) return html(429, 'Please try again later', help)
    let r; try { r = await property.optin(t) } catch (e) { console.error('keep tips failed', e.message); return html(500, 'Something went wrong', help) }
    if (r.state === 'blocklisted') return html(200, 'You are unsubscribed', `This address is unsubscribed from all our emails, so we can't add it back from here. ${help}`)
    if (r.state !== 'done') return html(500, 'Something went wrong', help)
    return html(200, "Thanks, you're in", `We'll keep sending you deck planning tips, project ideas and offers. You can unsubscribe at any time from any of our emails.`)
  }
  return html(200, 'Keep getting deck tips?', `Deck planning tips, project ideas and offers from Ottawa Deck Pro, a few times a season. Unsubscribe at any time.</p><form method="post" style="margin:0 0 14px"><button type="submit" style="background:#7CBC42;color:#121614;border:0;font-weight:700;font-size:15px;padding:13px 24px;border-radius:999px;cursor:pointer">Yes, keep me on the list</button></form><p style="margin:0;font-size:13px;color:#8a8f8b">Sent by Ottawa Deck Pro, 6930 Fallowfield Road, Ottawa, ON, 613-639-1744.`, false)
}

http.createServer(async (req, res) => {
  const send = (status, obj) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)) }
  try {
    const route = req.url.split('?')[0]
    if ((route === '/rentals' || route.startsWith('/rentals/') || route.startsWith('/api/rentals/')) && await rentals.handle(req, res, String(req.headers['x-real-ip'] || req.socket.remoteAddress || '').split(',')[0].trim().slice(0, 64))) return
    if (route === '/api/property/estimate' && req.method === 'POST') return estimateRoute(req, res, send)
    if (route === '/api/property/keep-tips') return keepTips(req, res)
    if (route.startsWith('/api/property/') && await property.handle(req, res, String(req.headers['x-real-ip'] || req.socket.remoteAddress || '').split(',')[0].trim().slice(0, 64))) return
    if (req.method === 'GET' && route === '/api/health') {
      const out = { ok: true, brevo: !!KEY, list: !!LIST_ID, lastError, keyFormat: KEY.startsWith('xkeysib-') ? 'api' : KEY ? 'other' : 'none', leads: { backup: !!LEADS_FILE, export: !!LEADS_FILE && LEADS_KEY.length >= 24, writable: LEADS_FILE ? (() => { try { fs.mkdirSync(LEADS_DIR, { recursive: true }); fs.accessSync(LEADS_DIR, fs.constants.W_OK); return true } catch { return false } })() : null }, crm: crm.status(), property: property.status() }
      out.rentals = rentals.health()
      if (KEY && req.url.includes('check=1')) {
        try { const r = await fetch(BREVO + '/account', { headers: { 'api-key': KEY, accept: 'application/json' } }); out.brevoStatus = r.status; if (!r.ok) out.brevoError = (await r.text()).slice(0, 300) } catch (e) { out.brevoError = e.message }
      }
      return send(200, out)
    }
    if (route === '/api/unsubscribe') {
      const u = new URL(req.url, 'http://x'), email = clean(u.searchParams.get('e'), 200), t = clean(u.searchParams.get('t'), 64)
      const html = (code, title, msg) => { res.writeHead(code, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(page(title, msg)) }
      const valid = KEY && isEmail(email) && t.length === 32 && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(unsubToken(email)))
      if (!valid) return html(400, 'Link not valid', `This unsubscribe link looks incomplete. Email <a href="mailto:hello@ottawadeckpro.ca">hello@ottawadeckpro.ca</a> and we'll remove you right away.`)
      if (req.method === 'POST') {
        try { await unsubscribe(email) } catch (e) { console.error(e.message); return html(500, 'Something went wrong', `Please email <a href="mailto:hello@ottawadeckpro.ca">hello@ottawadeckpro.ca</a> and we'll remove you right away.`) }
        return html(200, "You're unsubscribed", `${esc(email)} won't receive any more offers from Ottawa Deck Pro.`)
      }
      return html(200, 'Unsubscribe?', `Stop receiving offers and updates at ${esc(email)}.</p><form method="post" style="margin:0 0 14px"><button type="submit" style="background:#20252A;color:#fff;border:0;font-weight:700;font-size:15px;padding:13px 24px;border-radius:999px;cursor:pointer">Unsubscribe me</button></form><p style="margin:0">`)
    }

    if (route === '/api/leads.csv' && req.method === 'GET') {
      const key = new URL(req.url, 'http://x').searchParams.get('key') || ''
      if (!LEADS_FILE || LEADS_KEY.length < 24 || !sameKey(key, LEADS_KEY)) return send(404, { ok: false })
      res.writeHead(200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="ottawadeckpro-leads-${new Date().toISOString().slice(0, 10)}.csv"`, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' })
      return res.end(leadsCsv())
    }
    if (req.method !== 'POST' || !['/api/lead', '/api/subscribe', '/api/careers'].includes(route)) return send(404, { ok: false })
    // real visitor IP: Railway's edge overwrites X-Real-IP on every request (visitors can't fake it) and Caddy passes it on untouched.
    // This port only listens on 127.0.0.1, so nothing but Caddy can reach it. X-Forwarded-For only holds Railway's own proxy here.
    const ip = String(req.headers['x-real-ip'] || req.socket.remoteAddress || '').split(',')[0].trim().slice(0, 64)
    if (limited(ip)) return send(429, { ok: false, error: 'Too many submissions. Please call ' + PHONE + '.' })
    const fd = await readForm(req)
    if (clean(fd.get('company_website'))) return send(200, { ok: true }) // honeypot: pretend success
    if (!KEY) { console.error('BREVO_API_KEY not set'); return send(503, { ok: false, error: 'Form temporarily unavailable. Please call ' + PHONE + '.' }) }
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim()
    const base = /^(www\.)?ottawadeckpro\.ca$|\.up\.railway\.app$/.test(host) ? 'https://' + host : SITE
    const out = route === '/api/lead' ? await lead(fd, ip, base) : route === '/api/careers' ? await careers(fd) : await subscribe(fd, ip, base)
    send(out.status, out.status === 200 ? { ok: true } : { ok: false, error: out.error })
  } catch (e) {
    console.error('form error', e.message); lastError = { at: new Date().toISOString(), msg: String(e.message).replace(/xkeysib-[\w-]+/g, '[key]').slice(0, 300) }
    send(e.status || 500, { ok: false, error: 'Something went wrong. Please call ' + PHONE + '.' })
  }
}).listen(PORT, '127.0.0.1', () => { console.log('form api on', PORT); property.startCleanup() })
