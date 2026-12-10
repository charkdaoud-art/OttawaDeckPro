/* /privacy-policy: content in content/collections/privacy.json. Builds only in preview until the owner approves it. */
import React from 'react'
import { Document, Eyebrow, CrumbsFooter, crumbLd } from './ui'
import { ORIGIN } from './site'
import privacyJson from '../content/collections/privacy.json'

export const PRIVACY_PATH = '/privacy-policy'
export const PRIVACY = privacyJson as { approved: boolean; effective: string; intro: string; sections: { id?: string; h: string; p: string[] }[] }
export const effectiveLabel = () => { const e = PRIVACY.effective; return /^\d{4}-\d{2}-\d{2}$/.test(e) ? new Date(e + 'T12:00:00Z').toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : 'on the go-live date (preview)' }
const linkify = (t: string) => t.split(/(https:\/\/[^\s)]+)/).map((x, i) => (/^https:\/\//.test(x) ? <a key={i} href={x} rel="noopener" className="underline underline-offset-4">{x.replace(/^https:\/\//, '')}</a> : x))

export function PrivacyPage() {
  const url = ORIGIN + PRIVACY_PATH
  const trail: [string, string][] = [['Home', '/'], ['Privacy policy', PRIVACY_PATH]]
  const meta = { title: 'Privacy Policy | Ottawa Deck Pro', desc: 'How Ottawa Deck Pro collects, uses and protects your information on ottawadeckpro.ca, including estimate requests, emails and the Property Insights tool.', canonical: url, extraLd: [crumbLd(trail)] }
  return (
    <Document meta={meta}>
      <section className="bg-charcoal text-ivory">
        <div className="mx-auto max-w-[900px] px-5 pb-12 pt-32 lg:px-10 lg:pt-40">
          <Eyebrow>Privacy</Eyebrow>
          <h1 className="mt-4 font-display text-[clamp(1.98rem,4.1vw,2.88rem)] font-extrabold leading-[1.02] tracking-[-0.02em]">Privacy policy</h1>
          <p className="mt-5 max-w-2xl text-[15.5px] sm:text-[17px] leading-relaxed text-ivory/75">{PRIVACY.intro}</p>
        </div>
      </section>
      <section className="bg-white">
        <div className="mx-auto max-w-[900px] px-5 py-12 lg:px-10 lg:py-16">
          {PRIVACY.sections.map((s) => (
            <div key={s.h} id={s.id} className="border-b border-graphite/10 py-7 first:pt-0 last:border-0">
              <h2 className="font-display text-[22px] font-bold tracking-tight text-graphite">{s.h}</h2>
              {s.p.map((t, i) => <p key={i} className="mt-3 text-[16px] leading-relaxed text-graphite/80">{linkify(t)}</p>)}
            </div>
          ))}
          <p className="mt-8 text-[14px] text-graphite/70">Effective {effectiveLabel()}.</p>
        </div>
      </section>
      <CrumbsFooter trail={trail} />
    </Document>
  )
}
