// Property Insights PDF cover: an aerial view of the homeowner's own address, fetched per request and never stored.
// Provider: Esri ArcGIS Location Platform. Geocoding (not stored) + World Imagery tiles. Esri's static map terms allow
// use in printed or digital reports for customers, with attribution to Esri and its data providers.
// Only the street address is sent ("123 Main St, Ottawa, ON"): no name, email or other personal data.
// Env: PI_ARCGIS_KEY (API key from the ArcGIS Location Platform dashboard). Without it the PDF uses a branded graphic.
const KEY = () => process.env.PI_ARCGIS_KEY || ''
const GEOCODE = () => process.env.PI_ARCGIS_GEOCODE || 'https://geocode-api.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates'
const TILES = () => process.env.PI_ARCGIS_TILES || 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile'
export const MAP_ATTRIBUTION = 'Aerial imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community. Powered by Esri.'

/** Resolves to { tiles: [{ buf, dx, dy }], w, h, attribution } in pixels, or null (no key, no confident match, timeout, any error). */
export async function coverMap(address, { w = 880, h = 660, zoom = 19, timeoutMs = 4000 } = {}) {
  const key = KEY(); if (!key || !address) return null
  const street = String(address).replace(/\s*\(.*$/, '').trim()
  const num = (street.match(/^\d+/) || [])[0]
  const signal = AbortSignal.timeout(timeoutMs)
  try {
    const q = new URLSearchParams({ singleLine: `${street}, Ottawa, ON`, countryCode: 'CAN', maxLocations: '1', outFields: 'Addr_type,AddNum,RegionAbbr', forStorage: 'false', f: 'json', token: key })
    const g = await (await fetch(`${GEOCODE()}?${q}`, { signal })).json()
    const c = g?.candidates?.[0], at = c?.attributes || {}
    // only a confident rooftop or parcel-level match on the same civic number in Ontario; otherwise no image
    if (!c || c.score < 90 || !['PointAddress', 'Subaddress'].includes(at.Addr_type) || (num && String(at.AddNum) !== num) || (at.RegionAbbr && at.RegionAbbr !== 'ON')) return null
    const lon = c.location.x, lat = c.location.y
    if (!(lat > 44.9 && lat < 45.6 && lon > -76.4 && lon < -75.2)) return null // Ottawa area only
    const n = 256 * 2 ** zoom, s = Math.sin((lat * Math.PI) / 180)
    const px = ((lon + 180) / 360) * n, py = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n
    const x0 = Math.round(px - w / 2), y0 = Math.round(py - h / 2)
    const jobs = []
    for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + h - 1) / 256); ty++)
      for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + w - 1) / 256); tx++)
        jobs.push(fetch(`${TILES()}/${zoom}/${ty}/${tx}?token=${encodeURIComponent(key)}`, { signal }).then(async (r) => {
          if (!r.ok) throw new Error('tile ' + r.status)
          const buf = Buffer.from(await r.arrayBuffer())
          if (!(buf[0] === 0xff && buf[1] === 0xd8) && !(buf[0] === 0x89 && buf[1] === 0x50)) throw new Error('tile format')
          return { buf, dx: tx * 256 - x0, dy: ty * 256 - y0 }
        }))
    return { tiles: await Promise.all(jobs), w, h, attribution: MAP_ATTRIBUTION }
  } catch { return null }
}
