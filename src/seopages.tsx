/* Permanent SEO pages and the /resources hub (seo/README.md, seo/STRATEGY.md section 5).
   One shared template built from the site's own components. Content lives in src/seo-content.ts. */
import React from 'react'
import pricingJson from '../content/collections/pricing.json'
import reviewsJson from '../content/collections/reviews.json'
import beforeAfterJson from '../content/collections/beforeAfter.json'
import settingsJson from '../content/collections/settings.json'
import { BRAND, ORIGIN, PHOTOS, type Photo } from './site'
import { CTX, href, imgSrc, Inline } from './lib'
import { Document, CrumbsFooter, crumbLd, faqLd, EstimateSection, Btn, Arrow, Eyebrow, Img, TrustBar, FaqBlock, Stars, GLogo, type Meta } from './ui'
import { DeckCalculator, CalcIntro } from './calculator'
import { PiBox } from './property-insights'
import { ConsultOffer } from './consult'
import { DesignVsBuilt } from './pages'
import { SEO_PAGES, HUB, HUB_PAGE, type SeoPage, type Section } from './seo-content'

/* ---------- prices: every figure comes from pricing.json (plus the owner's per-step stair range) ---------- */
const PR = pricingJson as any
const STEP = { low: 250, high: 700 } // OWNER-ANSWERS Q8, Nov 29 2026
const mat = (id: string) => PR.materials.find((m: any) => m.id === id)
const rl = (id: string) => PR.railings.find((r: any) => r.id === id)
const money = (n: number) => '$' + (Math.round(n / 100) * 100).toLocaleString('en-CA')
const exact = (n: number) => '$' + n.toLocaleString('en-CA')
export function fill(t: string): string {
  return t
    .replace(/\{p-steps\}/g, `${exact(STEP.low)} to ${exact(STEP.high)}`)
    .replace(/\{p:(\w+)\}/g, (_, id) => { const m = mat(id); return `$${m.low} to $${m.high}${m.plus ? '+' : ''}` })
    .replace(/\{r:(\w+)\}/g, (_, id) => { const r = rl(id); return `$${r.low} to $${r.high}` })
    .replace(/\{deck:(\d+):(\w+)\}/g, (_, a, id) => { const m = mat(id); return `${money(+a * m.low)} to ${money(+a * m.high)}${m.plus ? '+' : ''}` })
    .replace(/\{rail:(\d+):(\w+)\}/g, (_, lf, id) => { const r = rl(id); return `${money(+lf * r.low)} to ${money(+lf * r.high)}` })
    .replace(/\{area:(\d+):(\w+)\}/g, (_, b, id) => { const m = mat(id); return `${(Math.round(+b / m.high / 10) * 10).toLocaleString('en-CA')} to ${(Math.round(+b / m.low / 10) * 10).toLocaleString('en-CA')} sq ft` })
    .replace(/\{steps:(\d+)\}/g, (_, n) => `${money(+n * STEP.low)} to ${money(+n * STEP.high)}`)
    .replace(/\{sum:(\d+):(\w+):(\d+):(\w+):(\d+)\}/g, (_, a, id, lf, rid, n) => {
      const m = mat(id), r = rl(rid)
      return `${money(+a * m.low + +lf * r.low + +n * STEP.low)} to ${money(+a * m.high + +lf * r.high + +n * STEP.high)}${m.plus ? '+' : ''}`
    })
}
const plainText = (t: string) => fill(t).replace(/\[([^\]]*)\]\([^)]+\)/g, '$1')
const T = ({ t }: { t: string }) => <Inline text={fill(t)} />

/* ---------- which pages a build contains ---------- */
export const builtSeoPages = (preview: boolean) => SEO_PAGES.filter((p) => p.status === 'published' || preview)
export const hubBuilt = (preview: boolean) => HUB_PAGE.status === 'published' || preview

const isDraft = (p: { status: string }) => p.status !== 'published'
const DraftChip = () => <p className="mt-6 inline-block rounded-full bg-gold px-3 py-1 text-[12px] font-bold uppercase tracking-[0.16em] text-charcoal">Preview, not published</p>

/* ---------- sections ---------- */
function Hero({ p, trail }: { p: SeoPage; trail: [string, string][] }) {
  return (
    <section className="relative isolate flex min-h-[78svh] items-end overflow-hidden bg-charcoal text-ivory">
      <div className="parallax absolute inset-0 -z-10" data-parallax><Img photo={p.hero} eager className="hero-img kenburns h-full w-full object-cover" /></div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-charcoal via-charcoal/55 to-charcoal/30" />
      <div className="mx-auto w-full max-w-[1440px] px-5 pb-14 pt-36 lg:px-10 lg:pb-20">
        {isDraft(p) ? <DraftChip /> : null}
        <p className="reveal eyebrow mt-8 text-bronze-light">{p.eyebrow}</p>
        <h1 className="reveal mt-4 max-w-5xl font-display text-[clamp(2.34rem,5.25vw,4.48rem)] font-extrabold leading-[0.96] tracking-[-0.03em]">{p.h1}</h1>
        <p className="reveal mt-6 max-w-2xl text-[16px] sm:text-[18px] leading-relaxed text-ivory/85"><T t={p.lead} /></p>
        <div className="reveal mt-9 flex flex-wrap gap-3">
          <Btn to="#estimate">Get your free estimate <Arrow /></Btn>
          {p.calc ? <a href="#deck-pricing" className="btn btn-ghost-light">See instant pricing</a> : null}
          <a href={BRAND.phoneHref} className="btn btn-ghost-light" data-track="phone">Call {BRAND.phone}</a>
        </div>
        <p className="reveal mt-6 text-[12.5px] text-ivory/55">Photo: real Ottawa Deck Pro project.</p>
      </div>
    </section>
  )
}

function Answer({ p }: { p: SeoPage }) {
  return (
    <section className="bg-white">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-12 lg:grid-cols-[0.55fr_1.45fr] lg:gap-16 lg:px-10 lg:py-16">
        <div className="reveal"><Eyebrow>The short answer</Eyebrow><p className="mt-3 text-[13px] text-graphite/55">Updated {longDate(p.updated)}</p></div>
        <p className="reveal text-[clamp(1.03rem,1.48vw,1.16rem)] font-medium leading-[1.55] text-graphite"><T t={p.answer} /></p>
      </div>
    </section>
  )
}

function Table({ t }: { t: NonNullable<Section['table']> }) {
  return (
    <div className="reveal mt-8 overflow-x-auto rounded-[22px] border border-graphite/10 bg-white">
      <table className={`w-full border-collapse text-left text-[15px] ${t.head.length > 3 ? 'min-w-[560px]' : ''}`}>
        <thead><tr className="bg-sand/60">{t.head.map((h) => <th key={h} scope="col" className="px-5 py-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-graphite/60">{h}</th>)}</tr></thead>
        <tbody>{t.rows.map((r, i) => <tr key={i} className="border-t border-graphite/10 align-top">{r.map((c, j) => j === 0 ? <th key={j} scope="row" className="px-5 py-4 font-semibold text-graphite"><T t={c} /></th> : <td key={j} className="whitespace-normal px-5 py-4 leading-relaxed text-graphite/75"><T t={c} /></td>)}</tr>)}</tbody>
      </table>
      {t.note ? <p className="border-t border-graphite/10 px-5 py-3 text-[13.5px] text-graphite/60"><T t={t.note} /></p> : null}
    </div>
  )
}

function Body({ s, i }: { s: Section; i: number }) {
  const bg = i % 2 ? 'bg-ivory' : 'bg-white'
  const text = (
    <div className="min-w-0">
      {s.eyebrow ? <Eyebrow>{s.eyebrow}</Eyebrow> : null}
      <h2 id={s.id} className="reveal mt-3 font-display text-[clamp(1.62rem,2.62vw,2.16rem)] font-bold leading-[1.06] tracking-[-0.02em]">{s.h2}</h2>
      <div className="article mt-5 max-w-3xl">
        {s.body.map((b, k) => <p key={k} className="reveal"><T t={b} /></p>)}
        {s.bullets ? <ul className="reveal">{s.bullets.map((b, k) => <li key={k}><T t={b} /></li>)}</ul> : null}
      </div>
      {s.table ? <Table t={s.table} /> : null}
    </div>
  )
  return (
    <section className={bg}>
      <div className={`mx-auto max-w-[1440px] px-5 py-12 lg:px-10 lg:py-16 ${s.photo ? `grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-start lg:gap-16` : ''}`}>
        {text}
        {s.photo ? (
          <figure className="reveal overflow-hidden rounded-[26px] bg-sand shadow-[0_30px_70px_-40px_rgba(14,19,17,.5)] lg:sticky lg:top-28">
            <img src={imgSrc(s.photo.file)} alt={s.photo.alt} width={s.photo.w} height={s.photo.h} loading="lazy" decoding="async" className="aspect-[4/5] w-full object-cover" />
            {s.caption ? <figcaption className="px-5 py-4 text-[13.5px] leading-snug text-graphite/65">{s.caption}</figcaption> : null}
          </figure>
        ) : null}
      </div>
    </section>
  )
}

function Gallery({ g }: { g: NonNullable<SeoPage['gallery']> }) {
  return (
    <section className="bg-ivory">
      <div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-10 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><Eyebrow>{g.eyebrow}</Eyebrow><h2 className="mt-3 font-display text-[clamp(1.62rem,2.79vw,2.24rem)] font-bold leading-[1.05] tracking-tight">{g.h2}</h2><p className="mt-3 max-w-xl text-[15px] text-graphite/65">{g.sub}</p></div>
          <a href={href('/gallery')} className="text-[14px] font-semibold text-bronze-dark hover:underline">See all projects →</a>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
          {g.photos.map((ph) => (
            <figure key={ph.file} className="reveal overflow-hidden rounded-2xl bg-white">
              <img src={imgSrc(ph.file)} alt={ph.alt} width={ph.w} height={ph.h} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover transition duration-700 hover:scale-[1.04]" />
              <figcaption className="px-4 py-3 text-[13px] leading-snug text-graphite/65">{ph.alt}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

function BeforeAfter({ ids }: { ids: string[] }) {
  const items = ((beforeAfterJson as any).items as any[]).filter((b) => ids.includes(b.id))
  if (!items.length) return null
  return (
    <section className="bg-charcoal text-ivory">
      <div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-10 lg:py-16">
        <div className="reveal grid gap-4 lg:grid-cols-2 lg:items-end">
          <div><Eyebrow light>Before and after</Eyebrow><h2 className="mt-4 font-display text-[clamp(1.71rem,2.95vw,2.4rem)] font-semibold leading-[1.04] tracking-[-0.03em]">Real Ottawa Deck Pro {items.length > 1 ? 'transformations' : 'transformation'}.</h2></div>
          <p className="max-w-lg text-[16px] leading-relaxed text-ivory/65 lg:justify-self-end">Drag the handle to compare. Real photos of our own projects, never staged or generated.</p>
        </div>
        <div className={`mt-10 grid gap-8 ${items.length > 1 ? 'lg:grid-cols-2' : 'mx-auto max-w-[980px]'}`}>
          {items.map((b) => (
            <div key={b.id}>
              <div className="ba ba-wide reveal" data-ba style={{ ['--pos' as any]: '50%' }}>
                <img src={imgSrc(b.after.src)} alt={b.after.alt} className="ba-img" loading="lazy" />
                <div className="ba-before"><img src={imgSrc(b.before.src)} alt={b.before.alt} className="ba-img" loading="lazy" /></div>
                <span className="ba-tag left-4">Before</span><span className="ba-tag right-4">After</span>
                <input type="range" min="0" max="100" defaultValue="50" aria-label={`Compare before and after: ${b.title}`} className="ba-range" />
                <span className="ba-handle" aria-hidden="true" />
              </div>
              <p className="mt-4 text-[14.5px] text-ivory/65">{b.title}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Calc({ p }: { p: SeoPage }) {
  const c = p.calc!
  return (
    <section id="deck-pricing" className="calc-band text-ivory">
      <div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-10 lg:py-16">
        <DeckCalculator id={p.id.toLowerCase()} material={c.material} length={c.length} width={c.width} rail={c.rail} stairs={c.stairs} intro={<CalcIntro title={c.title} text={c.text} />} />
      </div>
    </section>
  )
}

/** Genuine Google reviews, quoted in full and unchanged, chosen by reviewer name. */
function PickedReviews({ names }: { names: string[] }) {
  const all = (reviewsJson as any).items as any[]
  const R = names.map((n) => all.find((r) => r.name === n)).filter(Boolean)
  if (!R.length) return null
  const G = (settingsJson as any).googleRating
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-10 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><Eyebrow>Client reviews</Eyebrow><h2 className="mt-3 font-display text-[clamp(1.62rem,2.79vw,2.24rem)] font-bold leading-[1.05] tracking-tight">What our clients say</h2></div>
          <a href={(settingsJson as any).googleReviewsUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-2 text-[14px] font-semibold"><GLogo size={18} />{G.value}<span className="text-gold"><Stars size={12} /></span><span className="text-graphite/60">{G.count} Google reviews</span></a>
        </div>
        <div className={`mt-8 grid gap-4 ${R.length > 3 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
          {R.map((r) => (
            <figure key={r.name} className="reveal flex flex-col rounded-[22px] bg-ivory p-7">
              <span className="text-gold"><Stars size={14} /></span>
              <blockquote className="mt-4 flex-1 text-[15.5px] leading-relaxed text-graphite/80">“{r.quote}”</blockquote>
              <figcaption className="mt-5 text-[14px] font-semibold">{r.name}<span className="font-normal text-graphite/55"> · Google review</span></figcaption>
            </figure>
          ))}
        </div>
        <a href={href('/reviews')} className="mt-8 inline-block text-[14px] font-semibold text-bronze-dark hover:underline">Read all reviews →</a>
      </div>
    </section>
  )
}

function Related({ p }: { p: SeoPage }) {
  return (
    <section className="bg-ivory">
      <div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-10 lg:py-16">
        <Eyebrow>Keep planning</Eyebrow>
        <h2 className="mt-3 font-display text-[clamp(1.62rem,2.62vw,2.08rem)] font-bold leading-[1.06] tracking-tight">Related guides and services</h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {p.related.map(([l, to, note]) => <li key={to}><a href={href(to)} className="group flex h-full flex-col rounded-[20px] border border-graphite/10 bg-white p-5 transition hover:border-graphite/30"><span className="text-[16px] font-semibold text-graphite group-hover:underline">{l}</span><span className="mt-1 text-[14px] text-graphite/60">{note}</span></a></li>)}
          {hubBuilt(CTX.preview) ? <li><a href={href('/resources')} className="flex h-full flex-col rounded-[20px] bg-charcoal p-5 text-ivory"><span className="text-[16px] font-semibold">All resources and planning guides</span><span className="mt-1 text-[14px] text-ivory/60">Pricing, sizes, permits and more</span></a></li> : null}
        </ul>
      </div>
    </section>
  )
}

function Sources({ p }: { p: SeoPage }) {
  if (!p.sources?.length) return null
  return (
    <section className="border-t border-graphite/10 bg-white">
      <div className="mx-auto max-w-[1440px] px-5 py-8 lg:px-10">
        <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-graphite/50">Sources</p>
        <ul className="mt-3 space-y-1.5 text-[13.5px] text-graphite/65">{p.sources.map(([l, u]) => <li key={u}><a href={u} target="_blank" rel="noopener" className="underline underline-offset-4 hover:text-graphite">{l}</a></li>)}</ul>
        <p className="mt-4 text-[13px] text-graphite/55">Rules change and every lot is different. This page is general information, not a ruling for your property: confirm with the City of Ottawa. Prices are preliminary, installed and before tax. Calculator ranges do not include footings, which usually add about $2,000 to $4,000 per deck. Final prices depend on measurements, site conditions and the details you choose. Page updated {longDate(p.updated)}.</p>
      </div>
    </section>
  )
}

const longDate = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })

/* ---------- page ---------- */
export function SeoTopicPage({ p }: { p: SeoPage }) {
  const trail: [string, string][] = [['Home', '/'], ['Resources', '/resources'], [p.h1.replace(/ in Ottawa$/, ''), p.path]]
  const qa = p.faqs.map(([q, a]) => [fill(q), fill(a)] as [string, string])
  const ld: object[] = [crumbLd(trail), faqLd(qa)]
  if (p.schema === 'Service') ld.push({ '@context': 'https://schema.org', '@type': 'Service', name: p.h1, serviceType: p.serviceType, description: plainText(p.desc), url: ORIGIN + p.path, areaServed: { '@type': 'City', name: 'Ottawa' }, provider: { '@type': 'LocalBusiness', name: BRAND.name, url: ORIGIN, telephone: BRAND.phone } })
  else ld.push({ '@context': 'https://schema.org', '@type': 'Article', headline: p.h1, description: plainText(p.desc), image: ORIGIN + '/img/' + p.hero.file, dateModified: p.updated, mainEntityOfPage: ORIGIN + p.path, author: { '@type': 'Organization', name: BRAND.name, url: ORIGIN }, publisher: { '@type': 'Organization', name: BRAND.name, logo: { '@type': 'ImageObject', url: ORIGIN + '/img/ottawa-deck-pro-logo.png' } } })
  const meta: Meta = { title: p.title, desc: fill(p.desc), canonical: ORIGIN + p.path, og: ORIGIN + '/img/' + p.hero.file, extraLd: ld, ...(isDraft(p) ? { robots: 'noindex' } : {}) }
  const secs = p.sections
  // calculator after the first (cost) section that mentions pricing, else after the second section
  const costAt = secs.findIndex((s) => s.id === 'cost' || s.id === 'material')
  const calcAfter = costAt >= 0 ? costAt : 1
  return (
    <Document meta={meta}>
      <Hero p={p} trail={trail} />
      <TrustBar />
      <Answer p={p} />
      {secs.map((s, i) => <React.Fragment key={s.id}>
        <Body s={s} i={i} />
        {i === 0 ? <PiBox path={p.path} /> : null}
        {i === 0 && p.beforeAfter?.length ? <BeforeAfter ids={p.beforeAfter} /> : null}
        {i === 1 && p.gallery ? <Gallery g={p.gallery} /> : null}
        {i === calcAfter && p.calc ? <Calc p={p} /> : null}
        {s.id === 'design' && p.designVsBuilt ? <section className="bg-white"><div className="mx-auto max-w-[1440px] px-5 pb-14 lg:px-10 lg:pb-20"><DesignVsBuilt built={pickBuilt()} /></div></section> : null}
      </React.Fragment>)}
      {p.reviews?.length ? <PickedReviews names={p.reviews} /> : null}
      <section className="bg-white"><div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-10 lg:py-16"><ConsultOffer to="#estimate" /></div></section>
      <FaqBlock heading={`${p.h1.replace(/ in Ottawa$/, '')}: questions, answered`} qa={qa} id="faq" />
      <Related p={p} />
      <EstimateSection heading={p.estimateHeading} photo={p.estimatePhoto} />
      <Sources p={p} />
      <CrumbsFooter trail={trail} />
    </Document>
  )
}
const pickBuilt = (): Photo => PHOTOS.luxuryCovered

/* ---------- /resources hub ---------- */
export function ResourcesHub() {
  const preview = CTX.preview
  const built = new Set(builtSeoPages(preview).map((p) => p.path))
  const newPaths = new Set(SEO_PAGES.map((p) => p.path))
  const draftPaths = new Set(SEO_PAGES.filter(isDraft).map((p) => p.path))
  // a new SEO page appears only in builds that contain it (never a link to an unpublished page)
  const cats = HUB.map((c) => ({ ...c, items: c.items.filter(([, to]) => !newPaths.has(to) || built.has(to)) })).filter((c) => c.items.length)
  const trail: [string, string][] = [['Home', '/'], ['Resources', HUB_PAGE.path]]
  const ld: object[] = [crumbLd(trail), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: HUB_PAGE.h1, description: HUB_PAGE.desc, url: ORIGIN + HUB_PAGE.path }]
  const meta: Meta = { title: HUB_PAGE.title, desc: HUB_PAGE.desc, canonical: ORIGIN + HUB_PAGE.path, og: ORIGIN + '/img/' + PHOTOS.aerialDeck.file, extraLd: ld, ...(isDraft(HUB_PAGE) ? { robots: 'noindex' } : {}) }
  return (
    <Document meta={meta}>
      <section className="relative isolate overflow-hidden bg-charcoal text-ivory">
        <img src={imgSrc(PHOTOS.aerialDeck.file)} alt={PHOTOS.aerialDeck.alt} className="absolute inset-0 -z-10 h-full w-full object-cover opacity-45" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-charcoal via-charcoal/70 to-charcoal/40" />
        <div className="mx-auto max-w-[1440px] px-5 pb-16 pt-40 lg:px-10 lg:pb-20">
          {isDraft(HUB_PAGE) ? <DraftChip /> : null}
          <p className="mt-8 eyebrow text-bronze-light">Plan your project</p>
          <h1 className="mt-4 max-w-4xl font-display text-[clamp(2.34rem,4.92vw,4rem)] font-extrabold leading-[0.98] tracking-[-0.03em]">{HUB_PAGE.h1}</h1>
          <p className="mt-6 max-w-2xl text-[16px] sm:text-[18px] leading-relaxed text-ivory/80">{HUB_PAGE.lead}</p>
          <nav aria-label="Resource categories" className="no-scrollbar mt-9 flex gap-2 overflow-x-auto pb-1">
            {cats.map((c) => <a key={c.id} href={'#' + c.id} className="shrink-0 rounded-full border border-ivory/20 px-4 py-2 text-[13.5px] font-semibold text-ivory/85 hover:bg-ivory/10">{c.title}</a>)}
          </nav>
        </div>
      </section>
      <div className="bg-ivory">
        <div className="mx-auto grid max-w-[1440px] gap-5 px-5 py-12 md:grid-cols-2 lg:px-10 lg:py-16">
          {cats.map((c) => (
            <section key={c.id} id={c.id} className="reveal rounded-[26px] bg-white p-7 lg:p-9">
              <h2 className="font-display text-[clamp(1.35rem,1.97vw,1.6rem)] font-bold leading-tight tracking-tight">{c.title}</h2>
              <p className="mt-2 text-[15px] text-graphite/60">{c.text}</p>
              <ul className="mt-5 divide-y divide-graphite/10 border-t border-graphite/10">
                {c.items.map(([l, to, note]) => (
                  <li key={to}><a href={href(to)} className="group flex items-start justify-between gap-4 py-3.5">
                    <span><span className="block text-[15.5px] font-semibold text-graphite group-hover:underline">{l}</span><span className="block text-[13.5px] text-graphite/55">{note}</span></span>
                    {draftPaths.has(to) ? <span className="shrink-0 rounded-full bg-gold/30 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-graphite/70">Preview</span> : <span className="shrink-0 text-bronze-dark" aria-hidden="true">→</span>}
                  </a></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
      <section className="bg-white"><div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-10 lg:py-16"><ConsultOffer to="#estimate" /></div></section>
      <EstimateSection />
      <CrumbsFooter trail={trail} />
    </Document>
  )
}
