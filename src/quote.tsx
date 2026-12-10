/* /quote: focused landing page for Google Ads clicks (owner brief, Dec 1 2026).
   noindex, nofollow; not linked from anywhere and not in the sitemap (src/build.tsx).
   Bare page: same head, tracking tags, form endpoints and /assets/site.js as every page, but no menu, footer, popup or occasion bar.
   The quote form reuses the site's form pieces and site.js (validation, honeypot, attribution, thank-you screen, generate_lead).
   Copy is the owner's wording only. Reviews are quoted word for word from reviews.json; FAQ answers come from the /faq page data. */
import React from 'react'
import { Document, Field, Svg, Arrow, OfferForm, PriceLockText, Logo } from './ui'
import { BRAND, PRICE_LOCK_UNTIL, priceLockOn } from './site'
import { imgSrc, Inline } from './lib'
import { BLOCKS } from './copy'
import { FAQS } from './faqs'
import settingsJson from '../content/collections/settings.json'
import reviewsJson from '../content/collections/reviews.json'

const RATING = (settingsJson as any).googleRating as { value: string | number; count: number }
const RATED = `${RATING.value} from ${RATING.count} Google reviews`
const BBB_URL = 'https://www.bbb.org/ca/on/stittsville/profile/deck-builder/ottawa-deck-pro-0117-255816'

// image captions as published in sitemap.xml
const CAP: Record<string, string> = {
  'luxury-composite-deck-covered-patio-ottawa': 'Custom composite deck with picture-frame border, lit stairs and lounge furniture under a covered balcony in Ottawa',
  'composite-deck-picture-frame-border-lit-stairs-ottawa': 'Composite deck with picture-frame border and lit cascading stairs',
  'aerial-composite-deck-glass-railing-balcony-ottawa': 'The finished deck built from the 3D design: composite deck with picture-frame border and lit stairs under a covered balcony',
  'grey-composite-deck-glass-railing-ottawa': 'Grey composite deck with black-framed glass railing, stair lights and full skirting',
  'composite-deck-diamond-inlay-privacy-screens-ottawa': 'Aerial view of a composite deck with two contrasting diamond inlays, black aluminum railing and decorative privacy panels',
  'composite-deck-black-privacy-screen-bbq-area-ottawa': 'Elevated composite deck with horizontal black privacy screen and BBQ area',
  'outdoor-sauna-cold-plunge-deck-ottawa': 'Cedar glass-front sauna and cold plunge on a composite deck under a louvred aluminum pergola',
  'second-storey-wood-deck-lattice-before-rebuild-ottawa': 'Before: weathered second-storey wood deck with lattice privacy panels and wood stairs',
  'second-storey-composite-deck-under-deck-enclosure-ottawa': 'After: second-storey composite deck with black aluminum railing, composite stairs and enclosed under-deck storage',
  '3d-deck-design-rendering-composite-deck-covered-balcony-ottawa': '3D design rendering of a composite deck with picture-frame border and step lights under a covered balcony in Ottawa',
  'composite-deck-black-aluminum-railing-ottawa': 'Long composite deck with black aluminum railing across the back of a house',
  'composite-deck-wraparound-stairs-led-step-lights-ottawa': 'Wraparound composite stairs with LED riser lights and contrasting fascia',
}
const GALLERY = ['composite-deck-black-aluminum-railing-ottawa', 'composite-deck-picture-frame-border-lit-stairs-ottawa', 'aerial-composite-deck-glass-railing-balcony-ottawa', 'grey-composite-deck-glass-railing-ottawa', 'composite-deck-diamond-inlay-privacy-screens-ottawa', 'composite-deck-black-privacy-screen-bbq-area-ottawa', 'outdoor-sauna-cold-plunge-deck-ottawa']

// the three reviews the owner picked, word for word from reviews.json (build fails if one is missing)
const REVIEWS = ['Melanie MacKay', 'Ali Lew', 'lala tahir'].map((n) => {
  const r = ((reviewsJson as any).items as { name: string; quote: string }[]).find((x) => x.name === n)
  if (!r) throw new Error('/quote: review not found: ' + n)
  return r
})

// FAQ answers word for word from the /faq page data (Wix blocks with owner-approved corrections, then the FAQ library)
function faqAnswer(q: string): string {
  const raw = BLOCKS['/faq'] || []
  for (let i = 0; i < raw.length; i++) {
    if (raw[i].t === 'h3' && raw[i].x === q) {
      const a: string[] = []
      for (let j = i + 1; j < raw.length && raw[j].t !== 'h3'; j++) if (raw[j].t === 'p' || raw[j].t === 'li') a.push((raw[j].t === 'li' ? '• ' : '') + (raw[j].x || ''))
      return a.join('\n')
    }
  }
  const f = FAQS.find((x) => x.q === q)
  if (!f) throw new Error('/quote: FAQ not found on /faq: ' + q)
  return f.a
}
const FAQ_QS = ['Do you offer warranties?', 'Are you insured?', 'Do you offer design or 3D renderings before building?', 'Do you handle permits?', 'How long does it take to build a deck?', 'How much deposit do you require?', 'What happens during a deck estimate?']
const OFFER_FAQ: [string, string] = ['How does the winter offer work?', 'Sign your contract by February 28, 2027 and we lock in 2026 pricing for a build that starts by June 30, 2027. If your signed project is $40,000 or more before tax, you also get $2,500 off, credited on your final invoice. Just join our list before you sign. The two offers can be used together.']

const Tick = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-11" /></svg>
const Phone = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1.9.4 1.8.7 2.7a2 2 0 01-.5 2.1L8 9.8a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.7.7a2 2 0 011.7 2z" /></svg>

/** The site's quote form markup (same classes, field names, honeypot and data-form), with the /quote options. */
function QuoteForm() {
  const sel = (label: string, name: string, opts: string[], dflt?: string) => (
    <label className="field ef-field sm:col-span-2">
      <span>{label}<i aria-hidden="true"> *</i></span>
      <span className="ef-input ef-select"><select name={name} required defaultValue={dflt ?? ''}>{dflt ? null : <option value="" disabled>Choose one</option>}{opts.map((o) => <option key={o}>{o}</option>)}</select></span>
      <em className="err" />
    </label>
  )
  return (
    <form id="quote-form" className="estimate-form ef" data-form="residential" noValidate encType="multipart/form-data">
      <input type="hidden" name="selections" data-selections />
      <input type="hidden" name="lead_source" value="Google Search" />
      <input type="hidden" name="contact_method" value="Phone" />
      <div className="ef-head">
        <div>
          <p className="ef-kicker">Free estimate · No obligation</p>
          <h2 className="ef-title">Tell us about your project</h2>
        </div>
        <span className="ef-badge"><span className="ef-dot" />Reply within 24 hours</span>
      </div>
      <div className="ef-progress" aria-hidden="true"><span data-ef-bar /></div>
      <div className="ef-body grid gap-4 sm:grid-cols-2">
        {sel('What are we building?', 'service', ['Deck', 'Backyard Makeover', '3D Design', 'Outdoor Wellness'], 'Deck')}
        <Field label="Your name" name="name" auto="name" required wide icon="user" placeholder="Full name" />
        <Field label="Email" name="email" type="email" auto="email" required icon="mail" placeholder="you@email.com" />
        <Field label="Phone" name="phone" type="tel" auto="tel" required icon="phone" placeholder="613-555-0123" />
        <Field label="Project location" name="area" auto="street-address" required wide icon="pin" placeholder="Address or neighbourhood, e.g. Kanata" />
        {sel('Budget range', 'budget', ['$30K to $40K', '$40K to $60K', '$60K to $90K', '$90K+', 'Not sure yet'])}
        {sel('When do you want to build?', 'timeline', ['As soon as possible', 'Spring 2027', 'Summer 2027', 'Fall 2027', 'Just planning'])}
        <label className="field ef-field sm:col-span-2"><span>Tell us about your project</span><textarea name="message" rows={3} placeholder="What would you like built? Anything we should know?" /></label>
      </div>
      <details className="ef-more">
        <summary><span className="ef-more-ico">+</span><span><b>Add project details</b><small>Optional: photos of your space</small></span></summary>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="field ef-drop sm:col-span-2"><span>Photos of your space</span><span className="ef-drop-box" data-ef-drop><Svg k="upload" size={24} /><b data-ef-drop-text>Drop photos here or tap to upload</b><small>Your yard, the old deck, inspiration</small><input type="file" name="photos" accept="image/*" multiple /></span></label>
        </div>
      </details>
      <input type="text" name="company_website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      <button type="submit" className="ef-submit">Get my free estimate <Arrow /></button>
      <p className="mt-3 text-center text-[13.5px] font-medium text-graphite/70">Free estimate. No obligation. We reply within 24 hours.</p>
      <p className="form-status ef-status" role="status" aria-live="polite">Your details go only to Ottawa Deck Pro. No spam, ever.</p>
    </form>
  )
}

const H2 = ({ children, light = false }: { children: React.ReactNode; light?: boolean }) => <h2 className={`font-display text-[clamp(1.53rem,3.44vw,2.08rem)] font-bold leading-[1.08] tracking-tight ${light ? 'text-ivory' : 'text-charcoal'}`}>{children}</h2>
const Img = ({ f, lazy = true, className = '' }: { f: string; lazy?: boolean; className?: string }) => <img src={imgSrc(f + '.webp')} alt={CAP[f]} className={className} loading={lazy ? 'lazy' : undefined} decoding="async" />

export function QuotePage() {
  const lock = priceLockOn()
  const meta = {
    title: 'Premium Composite & PVC Decks in Ottawa | Free Estimate | Ottawa Deck Pro',
    canonical: 'https://www.ottawadeckpro.ca/quote',
    robots: 'noindex, nofollow',
    og: 'https://www.ottawadeckpro.ca/img/composite-deck-wraparound-stairs-led-step-lights-ottawa.webp',
  } as any
  return (
    <Document meta={meta} bare>
      <div className="q-page bg-ivory pb-24 md:pb-0">
        {/* minimal top bar: logo (not a link) and phone */}
        <div className="bg-charcoal text-ivory">
          <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 py-3 lg:px-8">
            <div aria-label="Ottawa Deck Pro"><Logo inverse /></div>
            <a href="tel:+16136391744" className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-ivory/10 px-4 text-[15px] font-semibold"><Phone />{BRAND.phone}</a>
          </div>
        </div>

        {/* 1 HERO with the form */}
        <section className="relative isolate overflow-hidden bg-charcoal text-ivory">
          <img src={imgSrc('composite-deck-wraparound-stairs-led-step-lights-ottawa.webp')} alt={CAP['composite-deck-wraparound-stairs-led-step-lights-ottawa']} className="absolute inset-0 -z-10 h-full w-full object-cover opacity-45" {...({ fetchpriority: "high" } as any)} />
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-charcoal/70 via-charcoal/80 to-charcoal lg:bg-gradient-to-r lg:from-charcoal lg:via-charcoal/85 lg:to-charcoal/40" />
          <div className="mx-auto grid max-w-[1240px] gap-6 px-5 pb-10 pt-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-x-12 lg:px-8 lg:py-16">
            <div className="lg:col-start-1 lg:row-start-1">
              <h1 className="font-display text-[clamp(1.89rem,5.33vw,2.88rem)] font-extrabold leading-[1.02] tracking-tight">Premium Composite &amp; PVC Decks in Ottawa</h1>
              <p className="mt-4 text-[17px] leading-relaxed text-ivory/85 lg:text-[19px]">Designed in 3D. Built by our own Ottawa crew. Rated {RATED}.</p>
            </div>
            <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 text-graphite"><QuoteForm /></div>
            <div className="lg:col-start-1 lg:row-start-2">
              <p className="rounded-2xl bg-ivory/10 px-4 py-3 text-[15.5px] font-semibold leading-snug text-ivory">
                <PriceLockText>Sign by Feb 28, 2027 and lock in 2026 pricing. </PriceLockText>$2,500 off signed projects of $40K+. <a href="#offer" className="whitespace-nowrap text-[13px] font-medium text-ivory/70 underline underline-offset-2">See terms</a>
              </p>
              <ul className="mt-5 grid gap-2.5 text-[15.5px] font-medium sm:grid-cols-3 lg:grid-cols-1">
                {['WSIB covered', '$5M insured', '5-year workmanship warranty'].map((t) => <li key={t} className="flex items-center gap-2.5"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-bronze text-charcoal"><Tick /></span>{t}</li>)}
              </ul>
            </div>
          </div>
        </section>

        {/* 2 OFFER */}
        <section id="offer" className="scroll-mt-4 bg-white">
          <div className="mx-auto max-w-[1240px] px-5 py-12 lg:px-8 lg:py-16">
            {lock ? <div data-until={PRICE_LOCK_UNTIL}><H2>Winter offer: two ways to save</H2></div> : null}
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <PriceLockText as="div" className="rounded-3xl border border-graphite/10 bg-ivory p-6 lg:p-8"><p className="text-[15.5px] sm:text-[17px] font-semibold leading-relaxed text-charcoal">Sign your contract by February 28, 2027 and we lock in 2026 pricing for a build that starts by June 30, 2027.</p></PriceLockText>
              <div className="rounded-3xl border border-graphite/10 bg-ivory p-6 lg:p-8"><p className="text-[15.5px] sm:text-[17px] font-semibold leading-relaxed text-charcoal">Signed projects of $40,000 or more (before tax) get $2,500 off. One offer per household and property. Credited on your final invoice.</p></div>
            </div>
            <p className="mt-5 max-w-4xl text-[12.5px] leading-relaxed text-graphite/60">Valid on new projects with a signed contract of $40,000 or more, before tax. You must join the list before your contract is signed. One offer per household and property. Applied as a credit on your final invoice. No cash value. Available in Ottawa Deck Pro service areas only. Ottawa Deck Pro may change or end this offer at any time; offers already in a signed contract are honoured.<PriceLockText> Can be combined with the winter price lock.</PriceLockText></p>
            <div className="mt-10 max-w-3xl rounded-3xl bg-charcoal p-6 text-ivory lg:p-8">
              <h3 className="font-display text-[22px] font-bold">Join the list to claim your $2,500</h3>
              <div className="mt-4"><OfferForm id="offer-quote" dark /></div>
            </div>
          </div>
        </section>

        {/* 3 WHY */}
        <section className="bg-ivory">
          <div className="mx-auto max-w-[1240px] px-5 py-12 lg:px-8 lg:py-16">
            <H2>Why Ottawa Deck Pro</H2>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[RATED, 'WSIB covered: every employee and trade', '$5M liability insured: your home is protected', '5-year workmanship warranty, plus manufacturer warranties', 'Free 3D design: see your deck before we build it', 'Family-owned in Stittsville'].map((t) => (
                <li key={t} className="flex items-start gap-3 rounded-2xl bg-white p-5 text-[16px] font-semibold leading-snug text-charcoal shadow-sm"><span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-bronze/15 text-bronze-dark"><Tick /></span>{t}</li>
              ))}
            </ul>
            {/* BBB: remove if not approved (this whole block, including the HTML comment it prints) */}
            <div className="mt-6" dangerouslySetInnerHTML={{ __html: `<!-- BBB: remove if not approved --><a href="${BBB_URL}" target="_blank" rel="noopener" class="inline-flex min-h-[44px] items-center gap-3 rounded-2xl bg-white px-4 py-2.5 text-[14px] font-semibold text-charcoal shadow-sm"><img src="${imgSrc('bbb-accredited-ottawa-deck-pro.png')}" alt="BBB Accredited Business" width="44" height="44" class="h-11 w-11 shrink-0 object-contain" loading="lazy">BBB Accredited Business</a><!-- /BBB -->` }} />
          </div>
        </section>

        {/* 4 GALLERY */}
        <section className="bg-white">
          <div className="mx-auto max-w-[1240px] py-12 lg:px-8 lg:py-16">
            <div className="px-5 lg:px-0"><H2>Recent projects</H2></div>
            <ul className="q-swipe mt-8 flex snap-x snap-mandatory scroll-pl-5 gap-3 overflow-x-auto px-5 pb-2 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
              {GALLERY.map((f, i) => (
                <li key={f} className="w-[82%] shrink-0 snap-start sm:w-[46%] lg:w-auto">
                  <figure><Img f={f} lazy={i > 0} className="aspect-[4/3] w-full rounded-2xl object-cover" /><figcaption className="mt-2 text-[13px] leading-snug text-graphite/65">{CAP[f]}</figcaption></figure>
                </li>
              ))}
            </ul>
            <div className="mt-10 grid gap-8 px-5 lg:grid-cols-2 lg:px-0">
              <figure>
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative"><Img f="second-storey-wood-deck-lattice-before-rebuild-ottawa" className="aspect-[4/5] w-full rounded-2xl object-cover" /><span className="absolute left-2 top-2 rounded-full bg-charcoal/80 px-2.5 py-1 text-[12px] font-semibold text-ivory">Before</span></div>
                  <div className="relative"><Img f="second-storey-composite-deck-under-deck-enclosure-ottawa" className="aspect-[4/5] w-full rounded-2xl object-cover" /><span className="absolute left-2 top-2 rounded-full bg-bronze px-2.5 py-1 text-[12px] font-semibold text-charcoal">After</span></div>
                </div>
                <figcaption className="mt-2 text-[13.5px] leading-snug text-graphite/70">Second-storey deck rebuild: weathered wood stairs and lattice replaced with composite, black aluminum railing and enclosed under-deck storage</figcaption>
              </figure>
              <figure>
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative"><Img f="3d-deck-design-rendering-composite-deck-covered-balcony-ottawa" className="aspect-[4/5] w-full rounded-2xl object-cover" /><span className="absolute left-2 top-2 rounded-full bg-charcoal/80 px-2.5 py-1 text-[12px] font-semibold text-ivory">3D design</span></div>
                  <div className="relative"><Img f="luxury-composite-deck-covered-patio-ottawa" className="aspect-[4/5] w-full rounded-2xl object-cover" /><span className="absolute left-2 top-2 rounded-full bg-bronze px-2.5 py-1 text-[12px] font-semibold text-charcoal">Built</span></div>
                </div>
                <figcaption className="mt-2 text-[13.5px] leading-snug text-graphite/70">The finished deck built from the 3D design.</figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* 5 REVIEWS */}
        <section className="bg-ivory">
          <div className="mx-auto max-w-[1240px] px-5 py-12 lg:px-8 lg:py-16">
            <p className="flex items-center gap-2 text-[15px] font-semibold text-charcoal"><span className="text-gold">★★★★★</span>{RATING.value} · {RATING.count} Google reviews</p>
            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              {REVIEWS.map((r) => (
                <figure key={r.name} className="rounded-3xl bg-white p-6 shadow-sm">
                  <blockquote className="text-[15.5px] leading-relaxed text-graphite/85">“{r.quote}”</blockquote>
                  <figcaption className="mt-4 text-[14px] font-semibold text-charcoal">{r.name}<span className="font-normal text-graphite/55"> · Google review</span></figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 6 STEPS */}
        <section className="bg-white">
          <div className="mx-auto max-w-[1240px] px-5 py-12 lg:px-8 lg:py-16">
            <ol className="grid gap-4 md:grid-cols-3">
              {[['Send your project', 'Takes about 60 seconds. Free, no obligation.'], ['We call you within 24 hours', 'A complimentary phone consultation about your project.'], ['Design and estimate', 'A complimentary on-site consultation with measurements, a detailed estimate and 2D and 3D design.']].map(([h, t], i) => (
                <li key={h} className="rounded-3xl bg-ivory p-6">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-charcoal font-display text-[16px] sm:text-[18px] font-bold text-ivory">{i + 1}</span>
                  <h3 className="mt-4 font-display text-[16.5px] sm:text-[19px] font-bold text-charcoal">{h}</h3>
                  <p className="mt-1.5 text-[15.5px] leading-relaxed text-graphite/75">{t}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 7 FAQ */}
        <section className="bg-ivory">
          <div className="mx-auto max-w-[900px] px-5 py-12 lg:px-8 lg:py-16">
            <H2>Questions, answered</H2>
            <div className="mt-6 divide-y divide-graphite/10 rounded-3xl bg-white px-5 shadow-sm">
              {[...FAQ_QS.map((q) => [q, faqAnswer(q)] as [string, string]), ...(lock ? [OFFER_FAQ] : [])].map(([q, a]) => (
                <details key={q} className="group py-4" {...(q === OFFER_FAQ[0] ? { 'data-until': PRICE_LOCK_UNTIL } : {})}>
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-semibold text-charcoal">{q}<span className="text-[22px] text-bronze-dark transition group-open:rotate-45" aria-hidden="true">+</span></summary>
                  <div className="mt-2 space-y-2 text-[15.5px] leading-relaxed text-graphite/80">{a.split('\n').map((line, i) => <p key={i}><Inline text={line} /></p>)}</div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 8 FINAL CTA */}
        <section className="bg-charcoal text-ivory">
          <div className="mx-auto max-w-[900px] px-5 py-12 text-center lg:py-16">
            <H2 light>Ready to see your deck in 3D?</H2>
            <p className="mt-3 text-[15.5px] sm:text-[17px] text-ivory/80">Tell us about your project. We'll call you within 24 hours.</p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a href="#quote-form" className="btn btn-primary min-h-[48px] w-full justify-center sm:w-auto">Get my free estimate <Arrow /></a>
              <a href="tel:+16136391744" className="btn btn-ghost-light min-h-[48px] w-full justify-center sm:w-auto"><Phone />Call 613-639-1744</a>
            </div>
            <div className="mt-6 space-y-1 text-[14px] text-ivory/65">
              <p>Serving Ottawa, Kanata, Stittsville, Orleans, Almonte, Carleton Place and nearby areas.</p>
              <p>6930 Fallowfield Road, Ottawa, ON</p>
            </div>
          </div>
        </section>

        {/* 9 MOBILE STICKY BAR (phones only, hidden while the form is on screen) */}
        <div className="q-bar fixed inset-x-0 bottom-0 z-40 grid grid-cols-[auto_1fr] gap-2 border-t border-graphite/10 bg-white/95 p-3 backdrop-blur md:hidden" data-q-bar>
          <a href="tel:+16136391744" className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-graphite/20 px-5 text-[16px] font-semibold text-charcoal"><Phone />Call</a>
          <a href="#quote-form" className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-bronze px-5 text-[16px] font-bold text-charcoal">Get my free estimate</a>
        </div>
        <style dangerouslySetInnerHTML={{ __html: `.q-page .ef input,.q-page .ef select,.q-page .ef textarea{font-size:16px}.q-page .ef-submit{min-height:52px}.q-bar{transition:transform .25s ease}.q-bar.q-off{transform:translateY(110%)}.q-swipe{scrollbar-width:none}.q-swipe::-webkit-scrollbar{display:none}` }} />
        <script dangerouslySetInnerHTML={{ __html: `(function(){var b=document.querySelector('[data-q-bar]'),f=document.getElementById('quote-form');if(!b||!f||!('IntersectionObserver' in window))return;new IntersectionObserver(function(e){b.classList.toggle('q-off',e[0].isIntersecting)},{threshold:0.15}).observe(f)})()` }} />
      </div>
    </Document>
  )
}
