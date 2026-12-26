// ODP CRM (go.ottawadeckpro.ca): every website lead is saved as a CRM lead (replaced Jobber, Dec 2026).
// POST {ODP_CRM_URL}/api/public/v1/leads with the CRM API key. external_id = the lead backup id, so a retry
// returns the first lead instead of making a second one. The lead email and the customer confirmation stay the
// safety net: this runs after them, and a failure only sends the office a "Not saved in the CRM" email.
// Env: ODP_CRM_API_KEY (same key as the CRM rentals API), ODP_CRM_URL (default https://go.ottawadeckpro.ca)
const env = (k) => String(process.env[k] || '').trim().replace(/^['"]|['"]$/g, '').trim()
const BASE = (env('ODP_CRM_URL') || 'https://go.ottawadeckpro.ca').replace(/\/+$/, '')
const KEY = env('ODP_CRM_API_KEY')
const TIMEOUT = 8000

export const state = { lastSaved: null, lastError: null }
export const configured = () => !!KEY
export const status = () => ({ configured: configured(), url: BASE, lastSaved: state.lastSaved, lastError: state.lastError })

async function post(body) {
  const res = await fetch(BASE + '/api/public/v1/leads', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + KEY, 'content-type': 'application/json', accept: 'application/json', 'user-agent': 'ottawadeckpro.ca website' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT),
  })
  const text = await res.text()
  let json = null
  try { json = text ? JSON.parse(text) : null } catch {}
  return { status: res.status, json, text }
}

/** Saves one lead. Retries once on a network error or 5xx (safe: same external_id). Throws a short, key-free reason on failure. */
export async function saveLead(lead) {
  if (!KEY) throw new Error('ODP_CRM_API_KEY is not set')
  const body = {
    name: lead.name || '', email: lead.email || '', phone: lead.phone || '',
    address: lead.address || '', city: lead.city || '', postal_code: lead.postal_code || '',
    service: lead.service || '', message: lead.message || '', heard_about: lead.heard_about || '',
    details: lead.details && typeof lead.details === 'object' ? lead.details : {},
    external_id: lead.external_id,
  }
  let r, lastErr
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      r = await post(body)
      if (r.status < 500) break
      lastErr = new Error(`CRM answered ${r.status}`)
    } catch (e) { lastErr = new Error(e.name === 'TimeoutError' ? 'CRM did not answer within 8 seconds' : 'CRM unreachable: ' + String(e.message).slice(0, 120)) ; r = null }
    if (attempt === 0) await new Promise((ok) => setTimeout(ok, 1500))
  }
  if (!r) throw lastErr
  if (r.status === 200 || r.status === 201) {
    const l = r.json?.lead || {}
    state.lastSaved = { at: new Date().toISOString(), number: l.number ?? null, repeat: r.status === 200 }
    return { id: l.id ?? null, number: l.number ?? null, status: l.status ?? null, repeat: r.status === 200 }
  }
  const msg = r.json?.error?.message || r.json?.error?.code || r.json?.error || r.json?.message || r.text
  throw new Error(`CRM answered ${r.status}${msg ? ': ' + String(typeof msg === 'string' ? msg : JSON.stringify(msg)).replace(/\s+/g, ' ').slice(0, 200) : ''}`)
}
