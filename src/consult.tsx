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

export const STEPS: [string, string][] = [
  ['Plan your investment', 'Instant online pricing, or a quick call with our team.'],
  ['Meet your deck experts', 'A complimentary visit to measure and talk through ideas.'],
  ['Visualize your project', 'A detailed estimate, a 2D layout and realistic 3D renderings.'],
  ['Bring it to life', 'Approve your proposal and our crew builds it.'],
]

/** Homepage "how it works": one dark panel with the four steps (replaces the separate step cards and the former paid offer). */
export function ConsultOffer({ to = '#estimate', id }: { to?: string; id?: string }) {
  return (
    <div id={id} className="consult reveal">
      <div className="consult-copy">
        <p className="eyebrow text-bronze-light">Your project, step by step</p>
        <h2 className="mt-4 font-display text-[clamp(1.71rem,2.79vw,2.32rem)] font-semibold leading-[1.04] tracking-[-0.03em]">From first price to finished deck.</h2>
        <p className="mt-4 max-w-md text-[16px] leading-relaxed text-ivory/75">Transparent pricing first. Then a complimentary design consultation at your home.</p>
        <div className="mt-7"><Btn to={to}>Start planning your project <Arrow /></Btn></div>
      </div>
      <ol className="consult-steps">
        {STEPS.map(([t, d], i) => (
          <li key={t} className={i === 1 ? 'on' : ''}>
            <span className="consult-step-n">{String(i + 1).padStart(2, '0')}</span>
            <div><p className="consult-lbl">{t}</p><p className="consult-sub">{d}</p></div>
          </li>
        ))}
      </ol>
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
