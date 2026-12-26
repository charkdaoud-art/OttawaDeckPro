/* /careers (owner, Dec 26 2026): four roles and one application form. Each role shows only its own questions (data-cr-show). Applications go to /api/careers, which emails
   charbel@ with the resume and photos. They never touch the CRM leads, Brevo lists or tracking conversions. No pay shown. */
import React from 'react'
import { Document, Eyebrow, CrumbsFooter, crumbLd, Arrow } from './ui'
import { ORIGIN } from './site'
import { href } from './lib'

export const CAREERS_PATH = '/careers'
const SALES = 'Sales / Estimating', CARP = 'Deck Carpenter', LAB = 'Labourer / Helper', MEDIA = 'Content Creator'
const ROLES = [
  { id: SALES, title: 'Sales and estimating', text: 'Meet homeowners, measure their space, help design the project and prepare the quote. You guide clients from the first call to a signed contract.' },
  { id: CARP, title: 'Deck carpenter', text: 'Framing, finishing or both: footings, beams and stairs built square and to code, then decking, railings and trim in composite, PVC and wood. Experienced carpenters can grow into a crew lead.' },
  { id: LAB, title: 'Labourer / helper', text: 'Work alongside our carpenters: carrying material, digging footings, cutting, cleanup and learning the trade on real job sites. A good way to start.' },
  { id: MEDIA, title: 'Content creator', text: 'Part-time or contract. Film our builds on site and turn them into reels, before and afters and posts for Instagram, TikTok and YouTube.' },
]
const LOOK_FOR = ['Experience with composite decking (preferred for carpenters and sales)', 'Comfortable speaking English with clients and the crew', 'Works well on a team', 'A driver’s licence and a way to get to job sites']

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
      <section className="bg-charcoal text-ivory">
        <div className="mx-auto max-w-[1100px] px-5 pb-12 pt-32 lg:px-10 lg:pt-40">
          <Eyebrow>Careers</Eyebrow>
          <h1 className="mt-4 font-display text-[clamp(2.1rem,4.4vw,3.2rem)] font-extrabold leading-[1.02] tracking-[-0.02em]">Build with Ottawa Deck Pro.</h1>
          <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-ivory/75 sm:text-[17px]">We’re a family-owned deck builder in Stittsville, building premium decks, railings and outdoor spaces across Ottawa. We’re looking for people who take pride in their work and want to grow with a busy team.</p>
          <a href="#apply" className="btn btn-primary mt-8">Apply now <Arrow /></a>
        </div>
      </section>

      <section className="bg-ivory">
        <div className="mx-auto max-w-[1100px] px-5 py-12 lg:px-10 lg:py-16">
          <h2 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">Open roles</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map((r) => <article key={r.id} className="rounded-[20px] border border-graphite/10 bg-white p-6"><h3 className="font-display text-[19px] font-bold">{r.title}</h3><p className="mt-2 text-[14.5px] leading-relaxed text-graphite/75">{r.text}</p></article>)}
          </div>
          <h2 className="mt-12 font-display text-[clamp(1.4rem,2.6vw,1.9rem)] font-bold tracking-tight">What we look for</h2>
          <ul className="mt-4 grid gap-2 text-[15.5px] text-graphite/80 sm:grid-cols-2">
            {LOOK_FOR.map((t) => <li key={t} className="flex gap-3"><span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-bronze" />{t}</li>)}
          </ul>
        </div>
      </section>

      <section id="apply" className="scroll-mt-24 bg-white">
        <div className="mx-auto max-w-[900px] px-5 py-12 lg:px-10 lg:py-16">
          <h2 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">Apply</h2>
          <p className="mt-2 text-[15.5px] text-graphite/70">Takes about 3 minutes. We reply to every application.</p>
          <form className="cr-form mt-8" data-careers-form noValidate encType="multipart/form-data">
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
