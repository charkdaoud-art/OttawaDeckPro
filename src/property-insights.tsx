/* /property-insights: homeowner property history, deck age, condition check, preliminary pricing and report.
   Aliases /deck-age and /property-history are 301s (content/collections/redirects.json); /d is the postcard short link (Caddyfile).
   Lookups run on the server (server/property.mjs). The page never contains permit data; results are drawn by
   assets/property-insights.js after a single-address lookup. The calculator and the estimate form are the site's
   existing components, unchanged. Property Insights analytics events are prepared but switched off (see the script). */
import React from 'react'
import { Document, Eyebrow, Btn, Arrow, Img, EstimateSection, FaqBlock, faqLd, CrumbsFooter, crumbLd, Svg } from './ui'
import { PHOTOS, ORIGIN, BRAND } from './site'
import { DeckCalculator, CalcIntro, PRELIM_NOTE } from './calculator'
import { CTX, asset, imgSrc, href } from './lib'
import settingsJson from '../content/collections/settings.json'

export const PI_PATH = '/property-insights'
import pricingJson from '../content/collections/pricing.json'
const MAT_NOTE: Record<string, string> = Object.fromEntries(Object.entries((ownershipJson as any).materials).map(([k, m]: [string, any]) => [k, `${m.lifespan[0]} to ${m.lifespan[1]} years. ${m.upkeepNote}`]))
const MATS = (pricingJson as any).materials.map((m: any) => ({ label: m.label, low: m.low, high: m.high, plus: m.plus, note: MAT_NOTE[m.id] || '' }))
import ownershipJson from '../content/collections/ownership.json'
import guidanceJson from '../content/collections/pi-guidance.json'
import privacyJson from '../content/collections/privacy.json'
const PLAN_CFG = { ownership: ownershipJson, prices: Object.fromEntries((pricingJson as any).materials.map((m: any) => [m.id, { low: m.low, high: m.high }])) }
// recommendation photos: real Ottawa Deck Pro projects
const SAUNA = { file: 'outdoor-sauna-cold-plunge-deck-ottawa.webp', alt: 'Cedar glass-front sauna and cold plunge on a composite deck under a louvred aluminum pergola' }
const REC_PHOTOS = () => Object.fromEntries(Object.entries({ composite: PHOTOS.glassGrey, resurface: PHOTOS.after1, multilevel: PHOTOS.multiLevel, railings: PHOTOS.whiteRailRaised, lighting: PHOTOS.riserLights, privacy: PHOTOS.privacyDeck, covered: PHOTOS.litScreenPorch, pool: PHOTOS.pool, kitchen: PHOTOS.screenBbq, wellness: SAUNA }).map(([k, p]) => [k, { src: imgSrc(p.file), alt: p.alt }]))
const RATING = (settingsJson as any).googleRating as { value: string; count: string }
const CONSENT_TEXT = 'Yes, keep sending me deck planning tips, project ideas and offers after the first 6 months too. I can unsubscribe at any time.' // same wording as server/property.mjs (CONSENT_VERSION pi-consent-2026-12-06-v2)
export const PI_LICENCE = 'Contains information licensed under the Open Government Licence – City of Ottawa.'
export const PI_LICENCE_URL = 'https://www.ottawa.ca/opendata' // City page with the Open Data Licence version 2.0 text // City of Ottawa Open Data licence 2.0 attribution statement, as published

// 12 questions, owner-approved Dec 6 2026. Visible FAQ and FAQPage markup both come from this list.
// Coverage years must match the permit data (server: coverage.ON.note); update with each data refresh.
export const PI_FAQ: [string, string][] = [
  ['How can I find out how old my deck is?', 'Enter your address above. If a deck permit is on record, the report shows the year it was issued and how long ago that was. Your purchase documents or the previous owner can fill gaps.'],
  ['Where does Property Insights get its information?', 'From City of Ottawa building permit records published as open data, under the Open Government Licence, City of Ottawa. We match your address to those records and explain what they mean for your deck.'],
  ['Which years of Ottawa permit records are covered?', 'Permits issued from July 2011 to October 2026. The City has not published January to June 2011, and newer months appear as the City releases them.'],
  ['Does a permit date tell me when my deck was built?', 'Not exactly. A permit is issued before work starts, and a deck can be rebuilt without a new permit. Treat the date as a strong clue, not proof.'],
  ['What if no records match my address?', 'It doesn’t mean nothing was built. Low ground-level decks often need no permit, the work may predate July 2011, or it may be filed under another address format. You can still run the condition check and price a new deck.'],
  ['Can I see the recorded size of my deck?', 'No. The report shows when deck permits were issued, not their size. We measure every deck on site during the free estimate.'],
  ['Can the tool tell me if my deck needs replacing?', 'It gives a preliminary recommendation from ten quick questions: maintain, repair, resurface or replace. It is not an inspection. Our team confirms on site.'],
  ['Is Property Insights free?', 'Yes. The lookup, the full report, the PDF, the condition check and the cost calculator are all free.'],
  ['Why do you ask for my email?', 'To unlock the full report on screen and email you a copy with a private link. Requesting a report means we may email you about decks for up to 6 months. You can unsubscribe at any time.'],
  ['Can I download and share my report?', 'Yes. Download a PDF from the report page, or share the private link. The link works for 30 days, and anyone who has it can see the report.'],
  ['Can I estimate what a new deck would cost?', 'Yes. The calculator gives a preliminary price range by size, material, railing and stairs. A detailed estimate, 2D layout and 3D renderings are complimentary.'],
  ['Is this an official City of Ottawa report?', 'No. It is a free planning tool from Ottawa Deck Pro that uses the City’s open data. For certified copies of permit records, use the City’s [Access to Building Permit Records](https://ottawa.ca/en/planning-development-and-construction/building-and-renovating/access-building-permit-records) program.'],
]

const TRUST = ['Free property insights', 'No obligation', 'Your home’s recorded permit history', 'Personalized outdoor living recommendations', 'Locally owned and family operated']

const Q = ({ name, label, opts, hint }: { name: string; label: string; opts: [string, string][]; hint?: string }) => (
  <fieldset className="pi-q" data-q={name}>
    <legend>{label}</legend>
    {hint ? <p className="pi-q-hint">{hint}</p> : null}
    <div className="pi-chips">{opts.map(([v, l]) => <label key={v} className="pi-chip"><input type="radio" name={name} value={v} /><span>{l}</span></label>)}</div>
  </fieldset>
)

// idea card photos (real Ottawa Deck Pro projects from the photo library)
const PI_PHOTOS = () => Object.fromEntries(Object.entries({ assess: PHOTOS.before1, upgrade: PHOTOS.riserLights, pool: PHOTOS.pool, connect: PHOTOS.afterCovered, covered: PHOTOS.litScreenPorch, newbuild: PHOTOS.twoLevel, new: PHOTOS.groundComposite, lighting: PHOTOS.litStairs }).map(([k, p]) => [k, { src: imgSrc(p.file), alt: p.alt }]))

export function PropertyInsightsPage({ demo }: { demo?: object }) {
  const url = ORIGIN + PI_PATH
  const trail: [string, string][] = [['Home', '/'], ['Property Insights', PI_PATH]]
  const meta = {
    title: 'How Old Is My Deck? Free Ottawa Permit History | Ottawa Deck Pro',
    desc: 'Free for Ottawa homeowners: see your home’s building permit history, when your deck permit was issued and what a new deck could cost today.',
    canonical: url,
    og: ORIGIN + '/img/property-insights-how-old-is-your-deck-ottawa.jpg',
    extraLd: [
      { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Ottawa Deck Pro Property Insights', url, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', isAccessibleForFree: true, areaServed: { '@type': 'City', name: 'Ottawa' }, featureList: ['Building permit history for your address', 'Deck permit date and age', 'Deck condition check', 'Deck cost calculator', 'Downloadable PDF report'], offers: { '@type': 'Offer', price: '0', priceCurrency: 'CAD' }, provider: { '@type': 'LocalBusiness', '@id': ORIGIN + '/#business', name: BRAND.name }, description: 'Free tool for Ottawa homeowners: recorded building permit history, deck permit age, a deck condition check and preliminary deck pricing.' },
      crumbLd(trail), faqLd(PI_FAQ),
    ],
  }
  return (
    <Document meta={meta}>
      {/* HERO + ADDRESS SEARCH */}
      <section className="pi-hero relative isolate overflow-hidden bg-charcoal text-ivory">
        <div className="absolute inset-0 -z-10"><Img photo={PHOTOS.aerialDeck} eager className="h-full w-full object-cover opacity-45" /></div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-charcoal/80 via-charcoal/70 to-charcoal" />
        <div className="mx-auto max-w-[1440px] px-5 pb-14 pt-32 lg:px-10 lg:pb-20 lg:pt-40">
          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
            <div className="reveal">
              <p className="eyebrow text-bronze-light">Property Insights</p>
              <h1 className="mt-4 font-display text-[clamp(2.16rem,4.92vw,4rem)] font-extrabold leading-[0.98] tracking-[-0.03em]">Discover your property’s history and your deck’s age</h1>
              <p className="mt-6 max-w-xl text-[16px] sm:text-[18px] leading-relaxed text-ivory/80">See your home’s recorded improvement history, find out how old your deck could be, and explore your backyard’s potential.</p>
              <ul className="pi-trust mt-8">{TRUST.map((t) => <li key={t}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>{t}</li>)}</ul>
            </div>
            <form className="pi-search reveal" id="pi-search" noValidate data-pi-search autoComplete="on">
              <p className="pi-search-k"><span className="ef-dot" />Free personalized report</p>
              <ol className="pi-howto"><li><b>1</b>Enter your address</li><li><b>2</b>See what’s on record</li><li><b>3</b>Unlock your full report with your name and email</li></ol>
              <label className="pi-field">
                <span>Your street address</span>
                <span className="pi-input"><Svg k="pin" /><input name="street" type="text" required autoComplete="street-address" placeholder="e.g. 123 Maple Crescent" maxLength={120} enterKeyHint="search" aria-describedby="pi-search-help" data-pi-places /></span>
              </label>
              <details className="pi-more">
                <summary>Add a unit number or postal code (optional)</summary>
                <div className="pi-more-grid">
                  <label className="pi-field"><span>Unit</span><span className="pi-input"><input name="unit" type="text" maxLength={8} placeholder="e.g. 4" autoComplete="address-line2" /></span></label>
                  <label className="pi-field"><span>Postal code</span><span className="pi-input"><input name="postal" type="text" maxLength={7} placeholder="K2S 1A1" autoComplete="postal-code" /></span></label>
                </div>
              </details>
              <label className="pi-confirm"><input type="checkbox" name="confirm" required /><span>I own, live at, or am authorized to research this property.</span></label>
              <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
              <button type="submit" className="ef-submit pi-go">Discover My Property <Arrow /></button>
              <p className="pi-status" role="status" aria-live="polite" data-pi-status id="pi-search-help">We show how many records we found right away. Your first name and email unlock the full report, which we also email to you.</p>
            </form>
          </div>
        </div>
      </section>

      {CTX.preview && demo ? <div className="pi-demo" data-pi-demo-bar><b>Preview demo.</b> This preview runs without the server, using invented test addresses. Try <button type="button" data-pi-try="20 Testmulti Ave">20 Testmulti Ave</button> <button type="button" data-pi-try="40 Testpool Dr">40 Testpool Dr</button> <button type="button" data-pi-try="50 Testreno Way">50 Testreno Way</button> <button type="button" data-pi-try="999 Testnowhere Rd">999 Testnowhere Rd</button></div> : null}

      {/* RESULTS (filled by assets/property-insights.js) */}
      <section id="pi-results" className="pi-results bg-ivory" hidden aria-live="polite" tabIndex={-1}>
        <div className="mx-auto max-w-[1180px] px-5 py-12 lg:px-10 lg:py-16" data-pi-results />
      </section>

      {/* BOOK MY FREE ESTIMATE: short form, opened from the results, the no-match page, the report email or the PDF (?e= token).
          Goes through the same pipeline as the site's estimate form (server/api.mjs estimateRoute). */}
      <section id="book" className="pi-book-wrap bg-charcoal text-ivory" hidden data-pi-book-wrap>
        <div className="mx-auto grid max-w-[1180px] gap-8 px-5 py-12 lg:grid-cols-[0.85fr_1.15fr] lg:px-10 lg:py-16">
          <div>
            <p className="eyebrow text-bronze-light">Free · No obligation</p>
            <h2 className="mt-3 font-display text-[clamp(1.8rem,3.28vw,2.32rem)] font-extrabold leading-[1.05] tracking-[-0.02em]">Book your free estimate</h2>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-ivory/75">Tell us what you have in mind. We measure, design and price your project with you: a detailed estimate, a 2D layout and 3D renderings, all complimentary.</p>
            <ul className="mt-6 grid gap-2 text-[15px] text-ivory/85">{['Reply within 24 hours', 'Your report details are included', 'No obligation'].map((t) => <li key={t} className="flex items-center gap-2"><Svg k="check" size={18} />{t}</li>)}</ul>
            <p className="mt-6 text-[14px] text-ivory/60">Prefer to talk? Call or text <a href="tel:6136391744" className="font-semibold text-ivory underline underline-offset-4">{BRAND.phone}</a>.</p>
          </div>
          <form className="pi-book ef" data-pi-book-form noValidate encType="multipart/form-data">
            <p className="pi-book-pre" data-pi-book-pre hidden>Your details from the report are filled in. Check them and add your phone number.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field ef-field"><span>First name<i aria-hidden="true"> *</i></span><span className="ef-input"><Svg k="user" /><input name="first" type="text" autoComplete="given-name" required maxLength={60} placeholder="First name" /></span></label>
              <label className="field ef-field"><span>Phone<i aria-hidden="true"> *</i></span><span className="ef-input"><Svg k="phone" /><input name="phone" type="tel" autoComplete="tel" inputMode="tel" required maxLength={30} placeholder="613-555-0123" /></span></label>
              <label className="field ef-field sm:col-span-2"><span>Email<i aria-hidden="true"> *</i></span><span className="ef-input"><Svg k="mail" /><input name="email" type="email" autoComplete="email" required maxLength={200} placeholder="you@email.com" /></span></label>
              <label className="field ef-field sm:col-span-2"><span>Project address<i aria-hidden="true"> *</i></span><span className="ef-input"><Svg k="pin" /><input name="address" type="text" autoComplete="street-address" required maxLength={160} placeholder="123 Maple Crescent, Ottawa" /></span></label>
            </div>
            <fieldset className="field pi-want mt-4"><legend>What would you like?<i aria-hidden="true"> *</i></legend><div className="pi-want-row">{[['new', 'New deck'], ['replace', 'Replace my deck'], ['repair', 'Repair or refresh'], ['railing', 'Railing'], ['other', 'Something else']].map(([v, t]) => <label key={v}><input type="radio" name="want" value={v} required /><span>{t}</span></label>)}</div></fieldset>
            <label className="field ef-field pi-tf"><span>Project timing</span><span className="ef-input"><select name="timeframe" className="pi-select" defaultValue=""><option value="">When might you start? (optional)</option>{['Spring 2027', 'Summer 2027', 'Fall 2027', 'Later', 'Just planning'].map((t) => <option key={t}>{t}</option>)}</select></span></label>
            <label className="field ef-field mt-4"><span>Anything we should know? (optional)</span><textarea name="note" rows={3} maxLength={1000} placeholder="Size, ideas, access, timing…" /></label>
            <label className="field ef-drop mt-4"><span>Photos (optional)</span><span className="ef-drop-box" data-pi-drop><Svg k="upload" size={24} /><b data-pi-drop-text>Add photos of your yard or deck</b><small>Up to 15 MB in total</small><input type="file" name="photos" accept="image/*" multiple /></span></label>
            <input type="hidden" name="t" /><input type="hidden" name="r" /><input type="hidden" name="condition" />
            <input type="text" name="company_website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
            <button type="submit" className="ef-submit">Book my free estimate <Arrow /></button>
            <p className="pi-small">We use these details only to prepare your estimate. See our <a href={href('/privacy-policy')} className="underline underline-offset-4">privacy policy</a>.</p>
            <p className="form-status" role="status" aria-live="polite" data-pi-book-status />
          </form>
        </div>
      </section>

      {/* CONDITION CHECK */}
      <section id="assess" className="bg-sand/60">
        <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-12 lg:grid-cols-[0.8fr_1.2fr] lg:px-10 lg:py-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Eyebrow>Deck condition check</Eyebrow>
            <h2 className="mt-4 font-display text-[clamp(1.71rem,2.95vw,2.4rem)] font-bold leading-tight tracking-tight">How is your deck holding up?</h2>
            <p className="mt-5 text-[16.5px] leading-relaxed text-graphite/75">Works with or without a permit record. Ten quick questions, and you get a preliminary recommendation based on clear rules: maintenance, repairs, resurfacing, replacement or a new deck.</p>
            <div className="mt-7 overflow-hidden rounded-[22px]"><Img photo={PHOTOS.beforeStorey} className="aspect-[4/3] w-full object-cover" sizes="(min-width:1024px) 34vw, 100vw" /></div>
            <p className="mt-3 text-[13px] text-graphite/70">A weathered second-storey deck before our crew rebuilt it.</p>
          </div>
          <form className="pi-assess" data-pi-assess noValidate>
            <div className="pi-assess-bar" aria-hidden="true"><span data-pi-assess-bar /></div>
            <Q name="has" label="1. Do you currently have a deck?" opts={[['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']]} />
            <div data-pi-if-deck>
              <Q name="age" label="2. Approximately how old is it?" hint="Your permit year can help, if one was found above." opts={[['0-5', 'Under 5 years'], ['5-10', '5 to 10 years'], ['10-15', '10 to 15 years'], ['15-20', '15 to 20 years'], ['20+', 'Over 20 years'], ['unknown', 'Not sure']]} />
              <Q name="material" label="3. What is the decking made of?" opts={[['pt', 'Pressure-treated wood'], ['cedar', 'Cedar'], ['composite', 'Composite'], ['pvc', 'PVC'], ['unknown', 'Not sure']]} />
              <Q name="boards" label="4. Are boards cracked, splintered or deteriorating?" opts={[['none', 'No'], ['some', 'A few'], ['many', 'Many']]} />
              <Q name="rot" label="5. Is there visible rot or soft wood?" opts={[['none', 'No'], ['some', 'In spots'], ['widespread', 'In many places']]} />
              <Q name="rail" label="6. Are any railings loose?" opts={[['no', 'No'], ['yes', 'Yes']]} />
              <Q name="stairs" label="7. What shape are the stairs in?" opts={[['fine', 'Solid'], ['worn', 'Worn'], ['unstable', 'Damaged or unstable'], ['none', 'No stairs']]} />
              <Q name="move" label="8. Any movement, sagging or uneven surfaces?" opts={[['no', 'No'], ['some', 'A little'], ['yes', 'Yes, noticeable']]} />
              <Q name="upkeep" label="9. Is maintenance becoming a problem?" opts={[['no', 'No'], ['some', 'Somewhat'], ['lots', 'Yes, it is a lot of work']]} />
            </div>
            <Q name="layout" label="10. Are you thinking about changing the layout or size?" opts={[['no', 'No'], ['maybe', 'Maybe'], ['yes', 'Yes']]} />
            <button type="submit" className="btn btn-dark mt-2 w-full justify-center">See my recommendation <Arrow /></button>
            <p className="pi-small">Have photos? Add them to your estimate request below. They go straight to our team with your request.</p>
            <div className="pi-assess-out" data-pi-assess-out hidden tabIndex={-1} aria-live="polite" />
            <details className="pi-rules">
              <summary>How the recommendation is worked out</summary>
              <ul>
                <li>No deck: new deck construction.</li>
                <li>Noticeable movement, damaged or unstable stairs, loose railings or widespread rot are treated as possible structural concerns. We recommend a professional assessment and ask you to avoid using the affected area until then.</li>
                <li>Points add up for board damage, rot, railings, stairs, movement, maintenance and age. Low totals point to maintenance, middle totals to repairs, and high totals or an older deck with wear to replacement.</li>
                <li>Worn boards or heavy upkeep with no structural concerns point to resurfacing, if the frame passes a professional check.</li>
                <li>A new size or layout points to replacement.</li>
              </ul>
              <p>This is a preliminary recommendation based on your answers. It is not a structural inspection and it never confirms that a deck is safe.</p>
            </details>
          </form>
        </div>
      </section>

      {/* PLANNING TOOLKIT (assets/property-insights-plan.js): works with or without a permit record */}
      <section id="pi-plan" className="bg-white">
        <div className="mx-auto max-w-[1180px] px-5 py-12 lg:px-10 lg:py-16">
          <div className="max-w-2xl"><Eyebrow>Plan your backyard</Eyebrow><h2 className="mt-4 font-display text-[clamp(1.71rem,2.95vw,2.4rem)] font-bold leading-tight tracking-tight">Sun, upkeep and the real cost of ownership.</h2><p className="mt-4 text-[16.5px] leading-relaxed text-graphite/70">Calculated for Ottawa, personalized with your answers. Open any section.</p></div>
          <div className="pi-xs mt-8">
            <details className="pi-x" open><summary><span>Sun and orientation</span><small>Sunrise, sunset and how much sun reaches your yard side in each season</small></summary><div data-pi-plan="sun" /></details>
            <details className="pi-x" id="pi-plan-care"><summary><span>Lifespan and maintenance</span><small>Typical ranges, a seasonal calendar and warning signs</small></summary><div data-pi-plan="care" /></details>
            <details className="pi-x" id="pi-plan-cost"><summary><span>10 and 20 year cost of ownership</span><small>Pressure-treated, cedar, composite and PVC compared, with editable assumptions</small></summary><div data-pi-plan="cost" /></details>
            <details className="pi-x" id="pi-plan-check"><summary><span>Your project checklist</span><small>From assessing your deck to your complimentary estimate</small></summary><div data-pi-plan="check" /></details>
          </div>
        </div>
      </section>

      {/* COST: the site's existing calculator, unchanged */}
      <section id="pi-cost" className="calc-band text-ivory">
        <div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-10 lg:py-16">
          <DeckCalculator id="pi-calc" target="#estimate" intro={<CalcIntro eyebrow="Plan your investment" title="What would your new deck cost today?" text="Choose a size, material, railing and stairs for a preliminary budget. Same pricing as our deck cost calculator." points={['Pressure-treated, cedar, composite or PVC', 'Railings and stairs included', 'No personal information required', 'Complimentary project guidance']} />} />
          <p className="mx-auto mt-6 max-w-3xl text-center text-[13px] leading-relaxed text-ivory/55">Lighting, privacy screens, covered structures and other upgrades are priced in your detailed estimate. All figures are preliminary budget estimates, subject to site conditions, design, structural requirements and final scope.</p>
        </div>
      </section>

      {/* REPORT */}
      <section id="report" className="bg-ivory">
        <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-12 lg:grid-cols-[1fr_1fr] lg:items-center lg:px-10 lg:py-16">
          <div>
            <Eyebrow>Free report and planning guide</Eyebrow>
            <h2 className="mt-4 font-display text-[clamp(1.71rem,2.95vw,2.4rem)] font-bold leading-tight tracking-tight">Your property. Your possibilities. Your personalized report.</h2>
            <p className="mt-4 text-[16px] leading-relaxed text-graphite/70">Finished the condition check or the calculator? Send yourself an updated report with your answers and preliminary price. No records found? You still get the planning guide, material comparison and next steps.</p>
            <ul className="check-list mt-6">
              {['Your recorded improvement timeline and deck permit history', 'Approximate deck age and your condition check results', 'Maintenance, resurfacing or replacement considerations', 'Material comparison and your preliminary price', 'Backyard ideas, project inspiration and a 2027 planning guide'].map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
          <form className="pi-report ef" data-pi-report noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field ef-field"><span>First name<i aria-hidden="true"> *</i></span><span className="ef-input"><Svg k="user" /><input name="first" type="text" autoComplete="given-name" required maxLength={60} placeholder="First name" /></span></label>
              <label className="field ef-field"><span>Phone (optional)</span><span className="ef-input"><Svg k="phone" /><input name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={30} placeholder="613-555-0123" /></span></label>
              <label className="field ef-field sm:col-span-2"><span>Email<i aria-hidden="true"> *</i></span><span className="ef-input"><Svg k="mail" /><input name="email" type="email" autoComplete="email" required maxLength={200} placeholder="you@email.com" /></span></label>
              <label className="field ef-field sm:col-span-2 pi-tf"><span>Project timing</span><span className="ef-input"><select name="timeframe" className="pi-select" defaultValue=""><option value="">When might you start? (optional)</option>{['Spring 2027', 'Summer 2027', 'Fall 2027', 'Later', 'Just planning'].map((t) => <option key={t}>{t}</option>)}</select></span></label>
            </div>
            <label className="pi-consent"><input type="checkbox" name="consent" value="yes" /><span>{CONSENT_TEXT}</span></label>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
            <button type="submit" className="ef-submit">Email my free report <Arrow /></button>
            <p className="pi-small">By requesting your report, you agree Ottawa Deck Pro may email you about decks and outdoor projects for up to 6 months. Unsubscribe anytime. Sent by Ottawa Deck Pro, {BRAND.street}, Ottawa, ON, {BRAND.phone}, {BRAND.email}. The report includes the address you searched. See our <a href={href('/privacy-policy')} className="underline underline-offset-4">privacy policy</a>.</p>
            <p className="form-status" role="status" aria-live="polite" data-pi-report-status />
          </form>
        </div>
      </section>

      {/* EDUCATION */}
      <section className="bg-white">
        <div className="mx-auto max-w-[1180px] px-5 py-12 lg:px-10 lg:py-16">
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <Eyebrow>Your deck’s age</Eyebrow>
              <h2 className="mt-4 font-display text-[clamp(1.53rem,2.46vw,2rem)] font-bold leading-tight tracking-tight">How to find out how old your deck is</h2>
              <div className="prose-odp mt-5 space-y-4 text-[16px] leading-relaxed text-graphite/80">
                <p>When a deck needs a building permit in Ottawa, the permit records the address, the type of project and the date it was issued. That date is a strong clue to when your deck was built.</p>
                <p>It is a clue, not a certificate. A permit is issued before construction, a deck may have been rebuilt without a new permit, and many low ground-level decks never needed one. If several deck permits are on record, each one is shown so you can see the history for yourself.</p>
                <p>Warranties are not lifespans either. How long a deck lasts depends on the framing, footings and how it was built and maintained, not just the boards. Our guide on <a href={href('/post/how-long-does-a-composite-deck-last-ottawa')} className="underline decoration-bronze underline-offset-4">how long a composite deck lasts</a> explains what to look for.</p>
              </div>
            </div>
            <div>
              <Eyebrow>When to act</Eyebrow>
              <h2 className="mt-4 font-display text-[clamp(1.53rem,2.46vw,2rem)] font-bold leading-tight tracking-tight">Maintain, resurface or replace?</h2>
              <div className="pi-paths mt-6">
                {[
                  ['Maintain', 'Cosmetic wear only. Clean, refinish wood on schedule and check railings, stairs and connections every year.'],
                  ['Repair', 'Damage in specific spots. A professional assessment tells you whether targeted repairs will do.'],
                  ['Resurface', 'New boards and railings on a sound frame. The structure must be professionally assessed first.'],
                  ['Replace', 'Structural concerns, widespread wear, or a new size and layout. Start with an on-site assessment.'],
                ].map(([t, d]) => <div key={t} className="pi-path reveal"><b>{t}</b><p>{d}</p></div>)}
              </div>
              <div className="mt-6 flex flex-wrap gap-3"><Btn to="#assess" variant="dark">Check my deck’s condition <Arrow /></Btn><Btn to="/decks" variant="outline">Explore deck replacement options</Btn></div>
            </div>
          </div>
          <div className="mt-14 grid gap-12 lg:grid-cols-2">
            <div>
              <Eyebrow>The records</Eyebrow>
              <h2 className="mt-4 font-display text-[clamp(1.53rem,2.46vw,2rem)] font-bold leading-tight tracking-tight">What Ottawa permit records can and can’t tell you</h2>
              <div className="prose-odp mt-5 space-y-4 text-[16px] leading-relaxed text-graphite/80">
                <p>The City’s open permit records cover permits issued from July 2011 to October 2026. Each record shows the address, the type of work and the date the permit was issued.</p>
                <p>A record doesn’t prove the work was built as described, and a missing record doesn’t mean nothing was built. Planning a new deck? Our guide to <a href={href('/post/deck-permit-ottawa')} className="underline decoration-bronze underline-offset-4">deck permits in Ottawa</a> explains when you need one.</p>
                <p>For certified copies of permit records, the City runs an <a href="https://ottawa.ca/en/planning-development-and-construction/building-and-renovating/access-building-permit-records" className="underline decoration-bronze underline-offset-4" rel="noopener">Access to Building Permit Records</a> program, for a fee.</p>
              </div>
            </div>
            <div>
              <Eyebrow>Lifespan</Eyebrow>
              <h2 className="mt-4 font-display text-[clamp(1.53rem,2.46vw,2rem)] font-bold leading-tight tracking-tight">How long decks last in Ottawa</h2>
              <dl className="pi-lifespan mt-6 text-[15px]">
                <div className="pi-lifespan-h"><dt>Decking</dt><dd>Typical lifespan with regular care</dd></div>
                {([['pt', 'Pressure-treated wood'], ['cedar', 'Cedar'], ['composite', 'Composite'], ['pvc', 'PVC']] as const).map(([k, l]) => { const r = (ownershipJson as any).materials[k].lifespan; return <div key={k}><dt>{l}</dt><dd>{r[0]} to {r[1]} years</dd></div> })}
              </dl>
              <p className="mt-4 text-[15px] leading-relaxed text-graphite/75">The framing and footings often decide when a deck is done, not the boards. Thinking about it? See <a href={href('/deck-replacement-ottawa')} className="underline decoration-bronze underline-offset-4">deck replacement in Ottawa</a> or <a href={href('/decks')} className="underline decoration-bronze underline-offset-4">compare deck materials</a>.</p>
            </div>
          </div>
          <div className="mt-14 grid gap-4 sm:grid-cols-3">
            {[PHOTOS.after1, PHOTOS.storeyEnclosure, PHOTOS.afterCovered].map((p) => <div key={p.file} className="overflow-hidden rounded-[20px]"><Img photo={p} className="aspect-[4/3] w-full object-cover" sizes="(min-width:640px) 33vw, 100vw" /></div>)}
          </div>
          <p className="mt-3 text-center text-[13px] text-graphite/70">Recent Ottawa Deck Pro projects. <a href={href('/gallery')} className="underline underline-offset-4">See more of our work</a></p>
        </div>
      </section>

      <FaqBlock heading="Property Insights questions" qa={PI_FAQ} />

      {/* carry results into the existing estimate form, only when the homeowner asks */}
      <div className="bg-charcoal" id="pi-prefill-wrap" hidden data-pi-prefill-wrap>
        <div className="mx-auto max-w-[1440px] px-5 pt-10 lg:px-10">
          <div className="pi-prefill">
            <p><b>Add your Property Insights to your estimate request?</b> We will fill in the project details below with your address, condition check and preliminary price. You can edit or remove anything before you send.</p>
            <button type="button" className="btn btn-primary" data-pi-prefill>Add my results</button>
          </div>
        </div>
      </div>
      <EstimateSection heading="Discuss your backyard transformation." sub="Request a professional deck assessment, explore replacement options or start planning a new deck. Reply within 24 hours." />

      <section className="bg-charcoal text-ivory/55">
        <div className="mx-auto max-w-[1180px] px-5 pb-10 pt-2 text-[12.5px] leading-relaxed lg:px-10">
          <p>A permit record is not proof the work was built. Not an official City of Ottawa document. Property Insights is shown for information only and is not a property inspection, a title search or a legal record. {PRELIM_NOTE}</p>
          <p className="mt-2">{PI_LICENCE} <a href={PI_LICENCE_URL} className="underline underline-offset-4" rel="noopener">Licence</a>{CTX.preview || (privacyJson as any).approved ? <> · <a href={href('/privacy-policy#insights')} className="underline underline-offset-4">How we handle your address</a></> : null}</p>
        </div>
      </section>

      <CrumbsFooter trail={trail} />
      {CTX.preview && demo ? <script type="application/json" id="pi-demo" dangerouslySetInnerHTML={{ __html: JSON.stringify(demo).replace(/</g, '\\u003c') }} /> : null}
      <script dangerouslySetInnerHTML={{ __html: `window.ODP_PI=${JSON.stringify({ rating: `${RATING.value} from ${RATING.count} Google reviews`, phone: BRAND.phone, phoneHref: BRAND.phoneHref, consentText: CONSENT_TEXT, preview: CTX.preview, links: { decks: href('/decks') }, photos: PI_PHOTOS(), toolUrl: ORIGIN + PI_PATH, logo: imgSrc('ottawa-deck-pro-logo.png'), coverPhoto: imgSrc(PHOTOS.luxuryCovered.file), qr: imgSrc('property-insights-qr-ottawa-deck-pro.png'), reportPhotos: [PHOTOS.frameStairs, PHOTOS.storeyEnclosure, PHOTOS.screenBbq].map((p) => imgSrc(p.file)), materials: MATS, prelim: PRELIM_NOTE, licence: PI_LICENCE, licenceUrl: PI_LICENCE_URL, guidance: guidanceJson, plan: PLAN_CFG, geo: { ON: { lat: 45.4215, lon: -75.6972, name: 'Ottawa' } }, recPhotos: REC_PHOTOS(), links: { decks: href('/decks'), '/decks': href('/decks'), '/railings': href('/railings'), '/backyard-makeover': href('/backyard-makeover'), '/wellness': href('/wellness'), '/gallery': href('/gallery'), '/post/deck-permit-ottawa': href('/post/deck-permit-ottawa') } })};` }} />
      <script src={asset('assets/property-insights-plan.js')} defer />
      <script src={asset('assets/property-insights.js')} defer />
      <script src={asset('assets/pi-places.js')} defer />
    </Document>
  )
}

/** Homepage, service page and blog promo for the tool: one component, used in several places. */
/** Property Insights box for SEO pages (service, area and blog pages). Secondary to the estimate CTA.
 *  Light: no Google script until someone taps the field (assets/site.js loads assets/pi-places.js on first focus).
 *  Submitting confirms the property statement in the fine print, so the lookup starts on arrival. The page slug
 *  travels as ?pi_src= (no personal info), and site.js fires the GA4 event pi_start with page_name. */
export const piSrc = (path: string) => path.replace(/^\//, '').replace(/\//g, '-').replace(/[^a-z0-9-]/gi, '').toLowerCase().slice(0, 80) || 'home'
export function PiBox({ path, inArticle = false }: { path: string; inArticle?: boolean }) {
  const box = (
    <aside className="pi-box" aria-label="Free Property Insights report">
      <div className="pi-box-copy">
        <p className="pi-box-k">Free tool · Property Insights</p>
        <p className="pi-box-h">How old is your deck? Get your free property report.</p>
        <p className="pi-box-sub">See your permit history, your deck’s age and what to plan for.</p>
      </div>
      <form className="pi-box-form" action={href(PI_PATH)} data-pi-box data-src={piSrc(path)} data-places={asset('assets/pi-places.js')} noValidate>
        <div className="pi-box-row">
          <label className="pi-box-field"><span className="sr-only">Your Ottawa street address</span><span className="pi-input"><Svg k="pin" /><input data-pi-street data-pi-places type="text" required autoComplete="street-address" placeholder="Your Ottawa street address" maxLength={120} enterKeyHint="go" /></span></label>
          <button type="submit" className="pi-box-btn">Get my report <Arrow /></button>
        </div>
        <p className="pi-box-fine" data-pi-box-status aria-live="polite">Free. Tapping the button confirms you own, live at, or are authorized to research this property.</p>
      </form>
    </aside>
  )
  if (inArticle) return box
  return <section className="bg-white"><div className="mx-auto max-w-[1180px] px-5 py-8 lg:px-10 lg:py-10">{box}</div></section>
}
/** Inserts the box before the subheading nearest the middle of an article (or at the middle if there are none). */
export function withMidBox(nodes: React.ReactNode[], path: string): React.ReactNode[] {
  const isH2 = (n: any) => n && (n.type === 'h2')
  const heads = nodes.map((n, i) => (isH2(n) ? i : -1)).filter((i) => i >= 2)
  const mid = nodes.length / 2
  const at = heads.length ? heads.reduce((b, i) => (Math.abs(i - mid) < Math.abs(b - mid) ? i : b), heads[0]) : Math.max(1, Math.round(mid))
  return [...nodes.slice(0, at), <PiBox key="pi-box" path={path} inArticle />, ...nodes.slice(at)]
}

export function PropertyInsightsPromo({ variant = 'band', dark = false }: { variant?: 'band' | 'card' | 'inline' | 'lookup'; dark?: boolean }) {
  if (variant === 'lookup') return (
    <section className="pi-home relative isolate overflow-hidden bg-charcoal text-ivory" aria-labelledby="pi-home-h">
      <div className="absolute inset-0 -z-10"><Img photo={PHOTOS.aerialDeck} className="h-full w-full object-cover opacity-30" /></div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-charcoal via-charcoal/90 to-charcoal/50" />
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-10 lg:py-20">
        <div className="reveal">
          <p className="eyebrow text-bronze-light">Free tool · Property Insights <span className="nav-new">New</span></p>
          <h2 id="pi-home-h" className="mt-4 font-display text-[clamp(2.16rem,4.43vw,3.68rem)] font-extrabold leading-[0.98] tracking-[-0.03em]">How Old Is Your Deck?</h2>
          <p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-ivory/75">Discover your property’s recorded improvement history, assess your deck and explore what replacing it could cost today. Free for Ottawa homeowners.</p>
          <ul className="pi-home-pts mt-6">{['When your deck permit was issued', 'Your home’s recorded improvement timeline', 'Condition check, costs and a branded PDF report'].map((t) => <li key={t}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>{t}</li>)}</ul>
          <form className="pi-home-form mt-8" action={href(PI_PATH)} data-pi-home>
            <label className="pi-field"><span>Your Ottawa street address</span><span className="pi-input"><Svg k="pin" /><input data-pi-street data-pi-places type="text" required autoComplete="street-address" placeholder="e.g. 123 Maple Crescent" maxLength={120} aria-label="Your Ottawa street address" /></span></label>
            <button type="submit" className="ef-submit">Get My Free Property Report <Arrow /></button>
            <p className="mt-3 text-center text-[12.5px] text-graphite/70">Free. You see what’s on record first; your name and email unlock the full report.</p>
          </form>
        </div>
        <div className="pi-home-viz reveal" aria-hidden="true">
          <p className="pi-promo-ex pi-promo-ex-d">Example report</p>
          <div className="pi-hv-deck"><b>14</b><span>years since<br />the deck permit</span></div>
          <div className="pi-hv-tl">
            {[['2026', 'Your report'], ['2019', 'Swimming pool enclosure permit'], ['2016', 'Basement renovation permit'], ['2012', 'Deck construction permit (rear yard)']].map(([y, t], i) => <div key={y} className={i === 0 ? 'on' : ''}><span>{y}</span><i>{t}</i></div>)}
          </div>
          <div className="pi-hv-chips"><span>Condition check</span><span>10 and 20 year costs</span><span>PDF report</span></div>
        </div>
      </div>
      <script src={asset('assets/pi-places.js')} defer />
      <script dangerouslySetInnerHTML={{ __html: `(function(){var f=document.querySelector('[data-pi-home]');if(!f)return;f.addEventListener('submit',function(e){e.preventDefault();var i=f.querySelector('[data-pi-street]'),v=JSON.stringify({street:i.value.trim(),unit:i.getAttribute('data-pi-unit')||'',postal:i.getAttribute('data-pi-postal')||''});try{sessionStorage.setItem('pi_address',v)}catch(x){}location.href=f.getAttribute('action')})})();` }} />
    </section>
  )
  const inner = (
    <div className={`pi-promo reveal ${dark ? 'pi-promo-dark' : ''}`}>
      <div className="pi-promo-copy">
        <p className={`eyebrow ${dark ? 'text-bronze-light' : 'text-bronze-dark'}`}>Free tool · Property Insights</p>
        <h2 className="mt-3 font-display text-[clamp(1.44rem,2.46vw,1.92rem)] font-bold leading-tight tracking-tight">How old is your deck?</h2>
        <p className={`mt-3 max-w-lg text-[16px] leading-relaxed ${dark ? 'text-ivory/70' : 'text-graphite/70'}`}>Enter your address to see your home’s recorded building permits, when your deck permit was issued and what a replacement could cost today.</p>
        <div className="mt-6 flex flex-wrap gap-3"><Btn to={PI_PATH}>Discover my property <Arrow /></Btn></div>
      </div>
      <div className="pi-promo-viz" aria-hidden="true">
        <p className="pi-promo-ex">Example</p>
        <div className="pi-promo-line"><span>2012</span><i>Deck construction permit</i></div>
        <div className="pi-promo-line"><span>2019</span><i>Swimming pool enclosure permit</i></div>
        <div className="pi-promo-line on"><span>{new Date().getFullYear()}</span><i>Deck permit issued about {new Date().getFullYear() - 2012} years ago</i></div>
      </div>
    </div>
  )
  if (variant === 'card') return inner
  return <section className={dark ? 'bg-charcoal text-ivory' : 'bg-white'}><div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-10 lg:py-16">{inner}</div></section>
}
