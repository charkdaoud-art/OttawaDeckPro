/* Shared quick deck pricing calculator. One pricing source (content/collections/pricing.json),
   one script (assets/site.js "deck pricing calculator"), used on /decks, the homepage and residential deck SEO pages. */
import React from 'react'
import pricingJson from '../content/collections/pricing.json'
import { PHOTOS, type Photo } from './site'
import { Arrow, Img } from './ui'

const P = pricingJson as any
export const MAT_PHOTO: Record<string, Photo> = { pt: PHOTOS.ptGazebo, cedar: PHOTOS.cedarDeck, composite: PHOTOS.privacyDeck, pvc: PHOTOS.screenBbq }
export const PRELIM_NOTE = 'Preliminary pricing for a typical Ottawa install, before tax. Final pricing depends on professional measurements, site conditions, material selections and the detailed scope of your project.'

type Props = {
  id?: string // keeps radio names unique if a page ever holds two calculators
  material?: 'pt' | 'cedar' | 'composite' | 'pvc'
  target?: string // the estimate section the "Get my detailed estimate" button prefills
  intro?: React.ReactNode // split layout: intro + result on the left, inputs on the right
  // presets for SEO pages (starting values only; the pricing logic and ranges are unchanged)
  length?: number
  width?: number
  rail?: 'none' | 'wood' | 'aluminum' | 'glass'
  stairs?: 'none' | 'short' | 'flight'
}

export function DeckCalculator({ id = 'calc', material = 'composite', target = '#estimate', intro, length = 16, width = 12, rail = 'aluminum', stairs = 'short' }: Props) {
  const cfg = { materials: P.materials, railings: P.railings, stairs: P.stairs }
  const n = (g: string) => `${id}-${g}`
  const inputs = (
    <div className="calc-inputs">
      <fieldset className="calc-group">
        <legend>1. Deck size</legend>
        <div className="calc-size">
          <label><span>Length (ft)</span><input type="number" min="4" max="80" step="1" defaultValue={length} data-calc-l inputMode="numeric" /></label>
          <span className="calc-x" aria-hidden="true">×</span>
          <label><span>Width (ft)</span><input type="number" min="4" max="60" step="1" defaultValue={width} data-calc-w inputMode="numeric" /></label>
          <p className="calc-area"><b data-calc-area>{length * width}</b> sq ft</p>
        </div>
        <input type="range" min="60" max="1200" step="10" defaultValue={Math.min(1200, length * width)} className="calc-range" data-calc-slider aria-label="Deck area in square feet" />
      </fieldset>
      <fieldset className="calc-group">
        <legend>2. Decking material</legend>
        <div className="calc-mats">
          {P.materials.map((m: any) => (
            <label key={m.id} className="calc-mat"><input type="radio" name={n('mat')} data-calc-group="mat" value={m.id} defaultChecked={m.id === material} /><span className="calc-mat-img"><Img photo={MAT_PHOTO[m.id]} className="h-full w-full object-cover" sizes="160px" /></span><span className="calc-mat-name">{m.label}</span><span className="calc-mat-price">${m.low} to ${m.high}{m.plus ? '+' : ''}/sq ft</span></label>
          ))}
        </div>
      </fieldset>
      <fieldset className="calc-group">
        <legend>3. Railing</legend>
        <div className="calc-chips">{P.railings.map((r: any) => <label key={r.id} className="calc-chip"><input type="radio" name={n('rail')} data-calc-group="rail" value={r.id} defaultChecked={r.id === rail} /><span>{r.label}</span></label>)}</div>
        <label className="calc-lf" data-calc-lf-wrap><span>Railing length (ft)</span><input type="number" min="0" max="400" defaultValue={length + 2 * width} data-calc-lf inputMode="numeric" /><small>Estimated from your size (3 open sides). Adjust if needed.</small></label>
      </fieldset>
      <fieldset className="calc-group">
        <legend>4. Stairs</legend>
        <div className="calc-chips">{P.stairs.map((s: any) => <label key={s.id} className="calc-chip"><input type="radio" name={n('stairs')} data-calc-group="stairs" value={s.id} defaultChecked={s.id === stairs} /><span>{s.label}</span></label>)}</div>
      </fieldset>
    </div>
  )
  const result = (
    <aside className="calc-result">
      <p className="text-[12px] font-semibold uppercase tracking-[0.22em] text-bronze-light">Your preliminary price</p>
      <p className="calc-total" data-calc-total aria-live="polite">$15,000 to $25,000</p>
      <p className="mt-5 text-[13px] leading-relaxed text-ivory/60">{PRELIM_NOTE}</p>
      <p className="mt-6 text-[15px] font-semibold text-ivory">Ready to bring your project to life?</p>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-ivory/65">Speak with our team to review your preliminary pricing, explore your options and arrange a complimentary professional on-site consultation.</p>
      <a href={target} className="btn btn-primary mt-5 w-full justify-center" data-calc-cta>Get my detailed estimate <Arrow /></a>
      <p className="mt-3 text-center text-[12.5px] text-ivory/50">No obligation. Just expert guidance.</p>
    </aside>
  )
  return (
    <div className={`calc reveal ${intro ? 'calc-split' : 'mt-12'}`} data-calc={JSON.stringify(cfg)} data-calc-target={target}>
      {intro ? <><div className="calc-intro">{intro}</div>{inputs}{result}</> : <>{inputs}{result}</>}
    </div>
  )
}

/** Left column copy for the split layout (homepage and SEO pages). */
export function CalcIntro({ eyebrow = 'Plan your investment', title, text, points = ['Instant preliminary pricing', 'No obligation', 'No personal information required', 'Complimentary project guidance'], as = 'h2' }: { eyebrow?: string; title: React.ReactNode; text: React.ReactNode; points?: string[]; as?: 'h2' | 'h3' }) {
  const H = as
  return <>
    <p className="eyebrow text-bronze-light">{eyebrow}</p>
    <H className="mt-4 font-display text-[clamp(1.8rem,2.95vw,2.48rem)] font-semibold leading-[1.04] tracking-[-0.03em]">{title}</H>
    <p className="mt-5 max-w-md text-[16.5px] leading-relaxed text-ivory/70">{text}</p>
    <ul className="calc-points mt-6">{points.map((p) => <li key={p}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>{p}</li>)}</ul>
  </>
}
