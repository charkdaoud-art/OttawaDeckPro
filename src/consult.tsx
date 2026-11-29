/* Residential consultation model: shared copy and components.
   Complimentary since Nov 29 2026 (owner): preliminary pricing, the first project discussion and the
   professional on-site design consultation are all complimentary. Never show a fee or a construction credit.
   Settings live in content/collections/consultation.json. */
import React from 'react'
import consultJson from '../content/collections/consultation.json'
import { Arrow, Btn } from './ui'

export const CONSULT = consultJson as { model: string; appliesTo: string[]; deliverables: string[]; leadSources: string[] }

const ICON = {
  price: 'M4 7h16M4 12h10M4 17h7M17 14l2 2 3-4',
  guide: 'M12 21s-7-6.1-7-11a7 7 0 1114 0c0 4.9-7 11-7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  design: 'M3 17l9 4 9-4M3 12l9 4 9-4M12 3l9 4-9 4-9-4 9-4z',
  build: 'M9 12l2 2 4-4M7 3h10a2 2 0 012 2v16l-7-3-7 3V5a2 2 0 012-2z',
}
const Ic = ({ d, className = '' }: { d: string; className?: string }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d={d} /></svg>

/** The residential journey: four cards, same look as the homepage step cards. */
export function JourneySteps({ dense = false }: { dense?: boolean }) {
  const steps: [string, string, string][] = [
    ['Plan your investment', 'Explore instant deck pricing or speak with our team to understand your options and set a preliminary budget.', 'Transparent pricing'],
    ['Meet your deck experts', 'After a first project discussion, we visit your property to measure, assess site conditions and talk through design ideas.', 'Expert guidance'],
    ['Visualize your project', 'Receive a detailed construction estimate, a custom 2D layout and realistic 3D renderings of your new outdoor space.', 'Personalized design'],
    ['Bring your vision to life', 'Approve your personalized proposal and our experienced crew transforms your backyard.', 'Craftsmanship'],
  ]
  return (
    <ol className={`journey grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 ${dense ? '' : 'mt-10'}`}>
      {steps.map(([t, d, tag], i) => (
        <li key={t} className="reveal journey-card rounded-2xl border border-graphite/10 bg-ivory p-5">
          <div className="flex items-center justify-between gap-3"><span className="font-display text-[13px] font-bold tracking-[0.18em] text-bronze-dark">STEP {String(i + 1).padStart(2, '0')}</span><span className={`journey-tag ${i % 2 === 0 ? 'journey-tag-soft' : ''}`}>{tag}</span></div>
          <p className="mt-3 text-[16px] font-semibold leading-snug">{t}</p>
          <p className="mt-1.5 text-[14px] leading-snug text-graphite/60">{d}</p>
        </li>
      ))}
    </ol>
  )
}

/** Homepage: the Ottawa Deck Pro experience (replaces the former paid consultation offer, same design). */
export function ConsultOffer({ to = '#estimate', id }: { to?: string; id?: string }) {
  return (
    <div id={id} className="consult reveal">
      <div className="consult-copy">
        <p className="eyebrow text-bronze-light">The Ottawa Deck Pro experience</p>
        <h3 className="mt-4 font-display text-[clamp(1.7rem,3vw,2.5rem)] font-semibold leading-[1.06] tracking-[-0.03em]">Exceptional projects begin with exceptional planning.</h3>
        <p className="mt-4 max-w-lg text-[16px] leading-relaxed text-ivory/75">You deserve more than a quick measurement and a price. Start with transparent preliminary pricing and expert guidance. After our first project discussion, we arrange a complimentary professional on-site design consultation.</p>
        <div className="mt-7"><Btn to={to}>Start planning your project <Arrow /></Btn></div>
      </div>
      <div className="consult-figs">
        <div className="consult-fig"><span className="consult-ic"><Ic d={ICON.price} /></span><span className="consult-lbl">Transparent pricing</span><span className="consult-sub">Understand your approximate investment before scheduling an on-site appointment.</span></div>
        <div className="consult-fig consult-fig-accent"><span className="consult-ic"><Ic d={ICON.design} /></span><span className="consult-lbl">Professional design</span><span className="consult-sub">Visualize your outdoor space with personalized 2D plans and realistic 3D renderings.</span></div>
        <p className="consult-tag">See your project before we build it. Know your investment before you commit.</p>
      </div>
    </div>
  )
}

/** Compact version for SEO and service pages, placed once, near the inquiry form. */
export function ConsultOfferCompact({ to = '#estimate', pricing }: { to?: string; pricing?: string }) {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-[1440px] px-5 py-10 lg:px-10 lg:py-12">
        <div className="consult-compact reveal">
          <div className="min-w-0">
            <p className="eyebrow text-bronze-dark">Complimentary design consultation</p>
            <p className="mt-2 text-[16px] font-semibold leading-snug text-charcoal">Plan your outdoor space with confidence.</p>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-graphite/65">Transparent preliminary pricing, then a complimentary professional on-site consultation with measurements, a detailed estimate, a custom 2D layout and 3D renderings.</p>
          </div>
          <div className="consult-compact-figs">
            <span><i className="consult-compact-ic"><Ic d={ICON.price} /></i>Transparent pricing</span>
            <span className="on"><i className="consult-compact-ic"><Ic d={ICON.design} /></i>2D and 3D design</span>
          </div>
          <div className="flex flex-wrap gap-2 lg:flex-col">
            {pricing ? <a href={pricing} className="btn btn-dark justify-center">Get instant deck pricing <Arrow /></a> : null}
            <a href={to} className={`btn ${pricing ? 'btn-outline' : 'btn-dark'} justify-center`}>Start planning my project</a>
          </div>
        </div>
      </div>
    </section>
  )
}
