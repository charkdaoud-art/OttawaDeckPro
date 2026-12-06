// Builds the preview-only demo answers from the synthetic fixture (invented addresses). Used by src/build.tsx --preview.
console.log = () => {} // keep stdout for the JSON only
process.env.PI_DB = process.env.PI_DB || new URL('./fixture.json.gz', import.meta.url).pathname
const { lookupPublic } = await import('../../server/property.mjs')
const key = (s) => String(s).toLowerCase().replace(/,.*$/, '').replace(/\b(avenue|ave)\b/, 'ave').replace(/\b(drive|dr)\b/, 'dr').replace(/\b(road|rd)\b/, 'rd').replace(/\b(street|st)\b/, 'st').replace(/[^a-z0-9]/g, '')
const out = {}
const addrs = ['20 Testmulti Ave', '40 Testpool Dr', '50 Testreno Way', '10 Testdeck Cres', '30 Testaddition St', '90 Testrebuild Ave', '60 Testloop Circ', '110 Testbalc Lane']
for (const a of addrs) out[key(a)] = lookupPublic(a)
out[key('70 Testrow Priv')] = lookupPublic('70 Testrow Priv')
out._coverage = lookupPublic('999 Testnowhere Rd').coverage
process.stdout.write(JSON.stringify(out))
