/* Residential consultation model (2027): shared copy and components.
   Amounts come from content/collections/consultation.json only. Never state HST, payment timing,
   cancellation, refund, credit expiry or minimum contract terms: the owner has not set them. */
import React from 'react'
import consultJson from '../content/collections/consultation.json'
import { Arrow, Btn } from './ui'

export const CONSULT = consultJson as { fee: number; credit: number; tax: string; appliesTo: string[]; deliverables: string[]; leadSources: string[] }
export const FEE_AMT = `$${CONSULT.fee}`
export const TAX = CONSULT.tax || '+ HST'
export const FEE = `${FEE_AMT} ${TAX}` // in sentences the fee always carries its tax note
export const CREDIT = `$${CONSULT.credit}`
export const EXTRA = `$${CONSULT.credit - CONSULT.fee}`

/** The residential journey: four cards, same look as the homepage step cards. */
export function JourneySteps({ dense = false }: { dense?: boolean }) {
  const steps: [string, string, string][] = [
    ['Plan your investment', 'Use our instant deck pricing calculator or talk to our team for complimentary project guidance. No commitment.', 'Complimentary'],
    ['Professional on-site consultation', 'We measure, assess site conditions, discuss materials and develop a personalized design approach.', FEE],
    ['Visualize your project', 'Receive your detailed construction estimate, custom 2D layout and personalized 3D renderings before anything is built.', 'Included'],
    ['Bring your vision to life', `Choose Ottawa Deck Pro and our crew builds what you approved, with a ${CREDIT} credit toward your construction contract.`, `${CREDIT} project credit`],
  ]
  return (
    <ol className={`journey grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 ${dense ? '' : 'mt-10'}`}>
      {steps.map(([t, d, tag], i) => (
        <li key={t} className="reveal journey-card rounded-2xl border border-graphite/10 bg-ivory p-5">
          <div className="flex items-center justify-between gap-3"><span className="font-display text-[13px] font-bold tracking-[0.18em] text-bronze-dark">STEP {String(i + 1).padStart(2, '0')}</span><span className={`journey-tag ${i === 0 || i === 2 ? 'journey-tag-soft' : ''}`}>{tag}</span></div>
          <p className="mt-3 text-[16px] font-semibold leading-snug">{t}</p>
          <p className="mt-1.5 text-[14px] leading-snug text-graphite/60">{d}</p>
        </li>
      ))}
    </ol>
  )
}

/** Full offer (homepage). Restrained: two figures, short copy, one button. */
export function ConsultOffer({ to = '#estimate', id }: { to?: string; id?: string }) {
  return (
    <div id={id} className="consult reveal">
      <div className="consult-copy">
        <p className="eyebrow text-bronze-light">Your commitment. Our commitment.</p>
        <h3 className="mt-4 font-display text-[clamp(1.7rem,3vw,2.5rem)] font-semibold leading-[1.06] tracking-[-0.03em]">Great outdoor spaces begin with thoughtful planning.</h3>
        <p className="mt-4 text-[16px] leading-relaxed text-ivory/75">Start with complimentary online pricing and expert guidance from our team. When you're ready, our {FEE} professional on-site design consultation gives you personalized recommendations, detailed measurements, a comprehensive construction estimate, custom 2D plans and realistic 3D renderings.</p>
        <p className="mt-3 text-[16px] leading-relaxed text-ivory/75">Choose Ottawa Deck Pro to build your project and we apply a {CREDIT} credit toward your construction contract.</p>
        <div className="mt-7 flex flex-wrap items-center gap-4"><Btn to={to}>Speak with our team <Arrow /></Btn><span className="text-[14px] text-ivory/55">Free to start. No payment to send a request.</span></div>
      </div>
      <div className="consult-figs">
        <div className="consult-fig"><span className="consult-amt">{FEE_AMT}<small className="consult-tax">{TAX}</small></span><span className="consult-lbl">Professional on-site design consultation</span><span className="consult-sub">Measurements, estimate, 2D plan and 3D renderings</span></div>
        <div className="consult-fig consult-fig-accent"><span className="consult-amt">{CREDIT}</span><span className="consult-lbl">Construction credit</span><span className="consult-sub">Your consultation fee credited back, plus an additional {EXTRA} from us</span></div>
        <p className="consult-tag">Because when you invest in us, we invest in you.</p>
      </div>
    </div>
  )
}

/** Compact offer for SEO and service pages, placed once, near the inquiry form. */
export function ConsultOfferCompact({ to = '#estimate', pricing }: { to?: string; pricing?: string }) {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-[1440px] px-5 py-10 lg:px-10 lg:py-12">
        <div className="consult-compact reveal">
          <div className="min-w-0">
            <p className="eyebrow text-bronze-dark">Free to get started</p>
            <p className="mt-2 text-[16px] font-semibold leading-snug text-charcoal">Preliminary pricing and your first phone consultation are complimentary.</p>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-graphite/65">When you're ready, our {FEE} on-site design consultation includes measurements, a detailed estimate, a 2D layout and 3D renderings. Build with us and we apply a {CREDIT} credit toward your construction contract.</p>
          </div>
          <div className="consult-compact-figs">
            <span><b>{FEE_AMT}<small className="consult-tax">{TAX}</small></b>On-site design consultation</span>
            <span className="on"><b>{CREDIT}</b>Construction credit</span>
          </div>
          <div className="flex flex-wrap gap-2 lg:flex-col">
            {pricing ? <a href={pricing} className="btn btn-dark justify-center">Get instant deck pricing <Arrow /></a> : null}
            <a href={to} className={`btn ${pricing ? 'btn-outline' : 'btn-dark'} justify-center`}>Get your preliminary price</a>
          </div>
        </div>
      </div>
    </section>
  )
}
