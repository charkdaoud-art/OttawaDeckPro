/* /careers (owner, Dec 26 2026): four roles and one application form. Each role shows only its own questions (data-cr-show). Applications go to /api/careers, which emails
   charbel@ with the resume and photos. They never touch the CRM leads, Brevo lists or tracking conversions. No pay shown. */
import React from 'react'
import { Document, Eyebrow, CrumbsFooter, crumbLd, Arrow } from './ui'
import { ORIGIN } from './site'
import { href, imgSrc } from './lib'

export const CAREERS_PATH = '/careers'
const SALES = 'Sales / Estimating', CARP = 'Deck Carpenter', LAB = 'Labourer / Helper', MEDIA = 'Content Creator'
const ROLES = [
  { id: SALES, title: 'Sales and estimating', text: 'Meet homeowners, measure their space, help design the project and prepare the quote. You guide clients from the first call to a signed contract.', tags: ['Site visits', '3D design', 'Quotes'], icon: 'sales' },
  { id: CARP, title: 'Deck carpenter', text: 'Framing, finishing or both: footings, beams and stairs built square and to code, then decking, railings and trim in composite, PVC and wood.', tags: ['Framing', 'Finishing', 'Grow into crew lead'], icon: 'carp' },
  { id: LAB, title: 'Labourer / helper', text: 'Work alongside our carpenters: carrying material, digging footings, cutting, cleanup and learning the trade on real job sites.', tags: ['Entry level', 'Learn the trade'], icon: 'lab' },
  { id: MEDIA, title: 'Content creator', text: 'Part-time or contract. Film our builds on site and turn them into reels, before and afters and posts.', tags: ['Reels', 'Before and afters', 'Posts'], icon: 'media' },
]
const LOOK_FOR = [
  { icon: 'deck', title: 'Composite experience', text: 'Preferred for carpenters and sales.' },
  { icon: 'chat', title: 'Clear English', text: 'With clients and the crew.' },
  { icon: 'team', title: 'Team player', text: 'We build together, every day.' },
  { icon: 'car', title: 'Licence and a ride', text: 'To get to job sites across Ottawa.' },
]
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
const ICONS: Record<string, React.ReactNode> = {
  sales: <><rect x="5" y="3.5" width="14" height="17.5" rx="2.5" {...P} /><path d="M9 3.5h6v3H9z" {...P} /><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4" {...P} /></>,
  carp: <><path d="M14 4.5l5.5 5.5-2 2L12 6.5z" {...P} /><path d="M13 9.5L4.5 18a1.8 1.8 0 002.5 2.5L15.5 12" {...P} /></>,
  lab: <><path d="M4 16.5a8 8 0 0116 0z" {...P} /><path d="M10 9V6.5a2 2 0 014 0V9M3 16.5h18v2.5H3z" {...P} /></>,
  media: <><rect x="3" y="5" width="18" height="14" rx="3.5" {...P} /><path d="M10 9.5v5l4.5-2.5z" {...P} /></>,
  deck: <><path d="M3 9h18M3 13h18M3 17h18M6 9v10M18 9v10" {...P} /></>,
  chat: <><path d="M4 5.5h16v10H9l-5 4z" {...P} /><path d="M8 10h8" {...P} /></>,
  team: <><circle cx="8" cy="8.5" r="3" {...P} /><circle cx="16.5" cy="9.5" r="2.5" {...P} /><path d="M2.5 19c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5M13.5 15c.9-.6 1.9-.9 3-.9 2.4 0 4.1 1.5 4.6 4.4" {...P} /></>,
  car: <><path d="M4 16v-4l2-5h12l2 5v4z" {...P} /><path d="M4 12h16" {...P} /><circle cx="7.5" cy="16.5" r="1.8" {...P} /><circle cx="16.5" cy="16.5" r="1.8" {...P} /></>,
}
const Ico = ({ k, size = 24 }: { k: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{ICONS[k]}</svg>
// the platforms we post on, shown as small coloured badges on the content creator card
const SOCIALS = (
  <div className="flex gap-1.5" aria-label="Instagram, Facebook, TikTok and YouTube">
    <span className="cr-soc bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#515BD4]" title="Instagram"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.3"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="#fff" /></svg></span>
    <span className="cr-soc bg-[#1877F2]" title="Facebook"><svg width="15" height="15" viewBox="0 0 24 24" fill="#fff"><path d="M14 8h3V4h-3c-2.8 0-4 1.7-4 4.2V10H7v4h3v6h4v-6h3l.5-4H14V8.6c0-.4.2-.6.6-.6z" /></svg></span>
    <span className="cr-soc bg-[#111]" title="TikTok"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round"><path d="M14 4v11a3.5 3.5 0 11-3.5-3.5" /><path d="M14 4c.4 2.4 2 4 4.5 4.2" /></svg></span>
    <span className="cr-soc bg-[#FF0000]" title="YouTube"><svg width="15" height="15" viewBox="0 0 24 24" fill="#fff"><path d="M9.5 7.5v9l7.5-4.5z" /></svg></span>
  </div>
)
const LIFE = [
  ['mike-installing-composite-decking-ottawa.webp', 'Installing composite decking in Ottawa'],
  ['deck-framing-construction-ottawa.webp', 'Deck framing on an Ottawa job site'],
  ['sami-and-ivy-ottawa-deck-pro-crew.webp', 'Sami from the Ottawa Deck Pro crew'],
  ['constantine-coast-ottawa-deck-pro-crew.webp', 'Constantine from the Ottawa Deck Pro crew'],
]

const YesNo = ({ name, label }: { name: string; label: string }) => (
  <fieldset className="cr-yn"><legend>{label}</legend>
    <label><input type="radio" name={name} value="Yes" required /> <span>Yes</span></label>
    <label><input type="radio" name={name} value="No" /> <span>No</span></label>
  </fieldset>
)

export function CareersPage() {
  const url = ORIGIN + CAREERS_PATH
  const trail: [string, string][] = [['Home', '/'], ['Careers', CAREERS_PATH]]
  const meta = { title: 'Careers at Ottawa Deck Pro | Deck Builder Jobs in Ottawa', desc: 'Join Ottawa Deck Pro. We are hiring deck carpenters, labourers, sales and estimating, and a content creator in Ottawa. Apply online and upload your resume.', canonical: url, extraLd: [crumbLd(trail)] }
  return (
    <Document meta={meta} noSell>
      <section className="cr-hero relative overflow-hidden bg-charcoal text-ivory">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pb-14 pt-28 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-10 lg:pb-20 lg:pt-36">
          <div>
            <Eyebrow>Careers · We’re hiring</Eyebrow>
            <h1 className="mt-4 font-display text-[clamp(2.3rem,5vw,3.8rem)] font-extrabold leading-[1] tracking-[-0.03em]">Build with<br /><span className="text-bronze-light">Ottawa Deck Pro.</span></h1>
            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-ivory/75 sm:text-[17px]">We’re a family-owned deck builder in Stittsville, building premium decks, railings and outdoor spaces across Ottawa. We’re looking for people who take pride in their work and want to grow with a busy team.</p>
            <div className="mt-8 flex flex-wrap gap-3"><a href="#apply" className="btn btn-primary">Apply now <Arrow /></a><a href="#roles" className="btn btn-ghost-light">See open roles</a></div>
            <div className="mt-8 hidden flex-wrap gap-2 sm:flex">{ROLES.map((r) => <a key={r.id} href="#apply" data-cr-pick={r.id} className="cr-chip"><Ico k={r.icon} size={15} />{r.title}</a>)}</div>
          </div>
          <figure className="relative">
            <div className="overflow-hidden rounded-[28px] ring-1 ring-ivory/10"><img src={imgSrc('ottawa-deck-pro-team.webp')} srcSet={`${imgSrc('ottawa-deck-pro-team-800w.webp')} 800w, ${imgSrc('ottawa-deck-pro-team.webp')} 1442w`} sizes="(min-width: 1024px) 560px, 100vw" width={1442} height={913} alt="The Ottawa Deck Pro team in front of a finished deck project in Ottawa" className="aspect-[16/11] w-full object-cover" fetchpriority="high" /></div>
            <figcaption className="cr-badge absolute -bottom-4 left-4 sm:left-6"><span className="cr-dot" />The Ottawa Deck Pro crew</figcaption>
          </figure>
        </div>
      </section>

      <section id="roles" className="scroll-mt-24 bg-ivory">
        <div className="mx-auto max-w-[1200px] px-5 py-14 lg:px-10 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4"><div><Eyebrow>Open roles</Eyebrow><h2 className="mt-3 font-display text-[clamp(1.8rem,3.4vw,2.6rem)] font-bold tracking-tight">Find your spot on the crew.</h2></div><p className="max-w-sm text-[15px] text-graphite/65">Pick a role to start your application. You can choose more than one.</p></div>
          <div className="cr-role-row mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map((r) => (
              <article key={r.id} className="cr-role">
                <div className="flex items-center justify-between gap-3">{r.icon === 'media' ? SOCIALS : <span className="cr-ico"><Ico k={r.icon} size={26} /></span>}</div>
                <h3 className="mt-5 font-display text-[20px] font-bold">{r.title}</h3>
                <p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-graphite/70">{r.text}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">{r.tags.map((t) => <span key={t} className="cr-tag">{t}</span>)}</div>
                <a href="#apply" data-cr-pick={r.id} className="cr-apply">Apply for this role <Arrow /></a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-[1200px] px-5 py-14 lg:px-10 lg:py-16">
          <Eyebrow>What we look for</Eyebrow>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {LOOK_FOR.map((x) => <div key={x.title} className="cr-look"><span className="cr-ico cr-ico-sm"><Ico k={x.icon} size={20} /></span><div><p className="font-semibold text-graphite">{x.title}</p><p className="mt-0.5 text-[14px] text-graphite/60">{x.text}</p></div></div>)}
          </div>
          <p className="mt-12 text-[13px] font-semibold uppercase tracking-[.14em] text-graphite/50">On the job with the crew</p>
          <div className="cr-life mt-4">
            {LIFE.map(([f, alt]) => <img key={f} src={imgSrc(f)} alt={alt} loading="lazy" decoding="async" />)}
          </div>
        </div>
      </section>

      <section id="apply" className="scroll-mt-24 bg-ivory">
        <div className="mx-auto max-w-[900px] px-5 py-12 lg:px-10 lg:py-16">
          <h2 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">Apply</h2>
          <p className="mt-2 text-[15.5px] text-graphite/70">Takes about 3 minutes. We reply to every application.</p>
          <form className="cr-form cr-card mt-8" data-careers-form noValidate encType="multipart/form-data">
            <fieldset className="cr-roles"><legend>Which role? <em>Pick one or more</em></legend>
              {ROLES.map((r) => <label key={r.id}><input type="checkbox" name="roles" value={r.id} /> <span>{r.title}</span></label>)}
            </fieldset>
            <div className="cr-grid">
              <label className="cr-field"><span>Full name</span><input type="text" name="name" autoComplete="name" required maxLength={120} /></label>
              <label className="cr-field"><span>Phone</span><input type="tel" name="phone" autoComplete="tel" required maxLength={40} /></label>
              <label className="cr-field"><span>Email</span><input type="email" name="email" autoComplete="email" required maxLength={200} /></label>
              <label className="cr-field"><span>Area you live in</span><input type="text" name="area" placeholder="Kanata, Orléans, Barrhaven..." required maxLength={120} /></label>
              <label className="cr-field"><span>Looking for</span><select name="availability" required defaultValue=""><option value="" disabled>Choose</option>{['Full-time', 'Part-time', 'Seasonal', 'Contract'].map((o) => <option key={o}>{o}</option>)}</select></label>
              <label className="cr-field"><span>Salary expectation or hourly rate</span><input type="text" name="pay" placeholder="$30/hour, $65,000/year..." required maxLength={80} /></label>
              <label className="cr-field"><span>When can you start?</span><input type="text" name="start" placeholder="Right away, March 2027..." required maxLength={80} /></label>
            </div>
            <div className="cr-grid" data-cr-show={[SALES, CARP, LAB].join('|')} data-cr-default>
              <label className="cr-field"><span>Years of experience in decks or construction</span><select name="experience" required defaultValue=""><option value="" disabled>Choose</option>{['None yet', 'Less than 1 year', '1 to 2 years', '3 to 5 years', '6 to 10 years', 'More than 10 years'].map((o) => <option key={o}>{o}</option>)}</select></label>
              <div data-cr-show={[SALES, CARP].join('|')} data-cr-default><label className="cr-field"><span>Experience with composite or PVC decking</span><select name="composite" required defaultValue=""><option value="" disabled>Choose</option>{['Yes, a lot', 'Some', 'Not yet'].map((o) => <option key={o}>{o}</option>)}</select></label></div>
              <div data-cr-show={CARP}><label className="cr-field"><span>What are you strongest at?</span><select name="strength" required defaultValue=""><option value="" disabled>Choose</option>{['Framing', 'Finishing', 'Both'].map((o) => <option key={o}>{o}</option>)}</select></label></div>
            </div>
            <div className="cr-yn-grid">
              <YesNo name="english" label="Comfortable speaking English with clients and the crew?" />
              <YesNo name="team" label="Happy working as part of a team?" />
              <YesNo name="licence" label="Valid driver’s licence?" />
              <YesNo name="transport" label="Your own way to get to job sites?" />

              <YesNo name="eligible" label="Legally able to work in Canada?" />
              <div data-cr-show={[CARP, LAB].join('|')} data-cr-default><YesNo name="heights" label="Working at Heights certificate?" /></div>
              <div data-cr-show={[CARP, LAB].join('|')} data-cr-default><YesNo name="boots" label="Your own safety boots?" /></div>
              <div data-cr-show={CARP}><YesNo name="tools" label="Your own carpentry tools?" /></div>
              <div data-cr-show={CARP}><YesNo name="lead" label="Have you led a crew or run a job site?" /></div>
            </div>
            <div className="cr-sales" data-cr-show={SALES} hidden>
              <h3>For sales and estimating <em>(optional)</em></h3>
              <label className="cr-field"><span>Experience quoting or selling home renovation projects</span><textarea name="sales_experience" rows={2} maxLength={1000} /></label>
              <label className="cr-field"><span>Comfortable reading plans or using design software? Which ones?</span><input type="text" name="software" maxLength={200} /></label>
            </div>
            <div className="cr-sales" data-cr-show={MEDIA} hidden>
              <h3>For the content creator role</h3>
              <label className="cr-field"><span>Link to your work (Instagram, TikTok, YouTube or portfolio)</span><input type="url" name="portfolio" placeholder="https://" required maxLength={300} /></label>
              <label className="cr-field"><span>Which apps do you shoot and edit with?</span><input type="text" name="editing" placeholder="CapCut, Premiere, Final Cut..." maxLength={200} /></label>
              <YesNo name="onsite" label="Able to come to job sites around Ottawa to film?" />
            </div>
            <div className="cr-grid">
              <label className="cr-field cr-file"><span>Resume <em>(PDF or Word, optional for carpenters, labourers and content creators)</em></span><input type="file" name="resume" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" /></label>
              <label className="cr-field cr-file"><span>Photos of your work <em>(optional, up to 6)</em></span><input type="file" name="photos" accept="image/jpeg,image/png,image/webp,image/heic" multiple /></label>
            </div>
            <label className="cr-field"><span>Tell us about yourself</span><textarea name="about" rows={4} maxLength={3000} placeholder="Recent jobs, what you're best at, what you're looking for." /></label>
            <label className="hidden" aria-hidden="true">Website<input type="text" name="company_website" tabIndex={-1} autoComplete="off" /></label>
            <p className="cr-err" data-cr-err role="alert" />
            <button type="submit" className="btn btn-primary mt-2 w-full justify-center sm:w-auto">Send my application <Arrow /></button>
            <p className="mt-4 text-[13px] leading-relaxed text-graphite/60">We use your application only to consider you for work at Ottawa Deck Pro. We keep applications for 12 months, then delete them. See our <a href={href('/privacy-policy')} className="underline underline-offset-4">privacy policy</a>.</p>
          </form>
          <div className="cr-thanks" data-cr-thanks hidden tabIndex={-1}>
            <h3 className="font-display text-[24px] font-bold">Thanks, we got your application.</h3>
            <p className="mt-2 text-[15.5px] text-graphite/75">We’ll be in touch soon. Questions? Call or text <a href="tel:6136391744" className="font-semibold underline underline-offset-4">613-639-1744</a>.</p>
          </div>
        </div>
      </section>
      <CrumbsFooter trail={trail} />
    </Document>
  )
}
