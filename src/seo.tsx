import React from 'react'
import { PHOTOS, type Photo } from './site'
import { MAT_PHOTO } from './calculator'
import { href, imgSrc } from './lib'
import type { Block, Section } from './parse'
import { Heading, BlockList, Btn, Arrow, Eyebrow, Sections } from './ui'

/* SEO location pages (deck-builder-*, composite-deck-*, ...): all original Wix text stays in the HTML.
   Long copy sits in a fold ("Read more") so the page reads like the main site while Google still gets every word and link. */

// Photo the owner asked to drop from every SEO page (house wrap visible in the shot).
export const SEO_REMOVED = new Set([PHOTOS.longRailing.file])

const X = PHOTOS
/* Per service family: cover photo, project grid (9 shown, cover skipped) and side photos for the folded copy.
   Each family gets photos of its own service. */
export const SEO_FAM: Record<string, { cover?: Photo; work: Photo[]; side: Photo[]; noun: string }> = {
  'deck-builder': { cover: X.wrapStairs, noun: 'Decks we built', work: [X.elevatedScreen, X.litScreenPorch, X.twoLevelWhite, X.litStairsFront, X.raisedScreen, X.porchStairsLit, X.smallComposite, X.wrapStairs, X.luxuryCovered, X.hero], side: [X.whiteRailSide, X.blackRailCorner] },
  'composite-deck': { cover: X.wrapStairs, noun: 'Composite decks we built', work: [X.twoLevelWhite, X.litStairsFront, X.raisedScreen, X.porchStairsLit, X.elevatedScreen, X.wrapStairs, X.greyRaised, X.litScreenPorch, X.luxuryCovered, X.multiLevel], side: [X.brownStairs, X.groundComposite] },
  'pvc-deck': { cover: X.wrapStairs, noun: 'Decks we built', work: [X.twoLevelWhite, X.raisedScreen, X.litStairsFront, X.porchStairsLit, X.elevatedScreen, X.whiteRailRaised, X.pool, X.wrapStairs, X.hero, X.greyRaised], side: [X.multiLevel, X.compositeLounge] },
  'aluminum-railing': { cover: X.wrapStairs, noun: 'Railings we installed', work: [X.litStairsFront, X.twoLevelWhite, X.elevatedScreen, X.blackRailCorner, X.privacyCorner, X.whiteRailRaised, X.raisedScreen, X.litScreenPorch, X.frontPorch, X.porchRailing], side: [X.stairRailing, X.porchRailing] },
  'glass-railing': { cover: X.wrapStairs, noun: 'Glass railings we installed', work: [X.aerialDeck, X.frostedGlass, X.glassStairs, X.stoneStairs, X.townRailing, X.frontRailing, X.litStairsFront, X.twoLevelWhite, X.blackRailCorner, X.whiteRailSide], side: [X.loungeBalcony, X.privacyCorner] },
  'deck-repair': { cover: X.wrapStairs, noun: 'Decks we rebuilt', work: [X.after1, X.after2, X.twoLevelWhite, X.ptBalcony, X.ptGazebo, X.build1, X.build2, X.whiteRailSide, X.ptRailing, X.ptLarge], side: [X.ptPlatform, X.cedarDeck] },
  'backyard-makeover': { cover: X.wrapStairs, noun: 'Backyards we transformed', work: [X.aerialDeck, X.afterCovered, X.ptGazebo, X.elevatedScreen, X.pool, X.twoLevelWhite, X.porchStairsLit, X.portico2, X.raisedStorage, X.raisedScreen], side: [X.coveredPatio, X.octagon] },
}
export const SEO_COVER: Record<string, Photo> = Object.fromEntries(Object.entries(SEO_FAM).filter(([, v]) => v.cover).map(([k, v]) => [k, v.cover!]))
export const SEO_WORK: Photo[] = SEO_FAM['deck-builder'].work
export const SEO_SIDE: Photo[] = SEO_FAM['deck-builder'].side

// "OUR DECKING OPTIONS" cards: our own photos instead of the old Wix ones
const CARD_PHOTO: [RegExp, Photo][] = [
  [/PRESSURE/i, MAT_PHOTO.pt],
  [/CEDAR/i, MAT_PHOTO.cedar],
  [/COMPOSITE/i, MAT_PHOTO.composite],
  [/PVC/i, MAT_PHOTO.pvc],
]
const local = (p: Photo): Block => ({ t: 'img', s: 'local:' + p.file, a: p.alt })

/** Swap removed photos and card photos for our own. Text blocks are never touched. */
export function seoSwap(secs: Section[], taken: Set<string> = new Set(), pool: Photo[] = SEO_SIDE): Section[] {
  let k = 0
  const swap = (b: Block) => {
    if (b.t !== 'img' || !b.s || b.s.startsWith('local:')) return b
    const f = mapFile(b.s)
    if (!SEO_REMOVED.has(f) && !taken.has(f)) { if (f) taken.add(f); return b }
    const p = pool.find((x) => !taken.has(x.file)) || pool[k++ % pool.length]
    taken.add(p.file); return local(p)
  }
  return secs.map((s: any) => {
    if (s.kind !== 'prose') return s.img ? { ...s, img: swap(s.img) } : s
    return {
      ...s,
      blocks: s.blocks.map(swap),
      imgs: s.imgs.map(swap),
      cards: s.cards.map((c: any) => { const hit = CARD_PHOTO.find(([re]) => re.test(c.title.x || '')); return hit ? { ...c, img: local(hit[1]) } : c }),
    }
  })
}
import imageMap from '../content/image-map.json'
const MAP = imageMap as Record<string, string>
const mapFile = (url: string) => MAP[url.split('/v1/')[0]] || ''

/** Collapsible text. Everything is in the HTML; only the visible height changes. */
export function Fold({ children, label = 'Read more', less = 'Show less', height = 'md', className = '' }: { children: React.ReactNode; label?: string; less?: string; height?: 'xs' | 'sm' | 'md'; className?: string }) {
  return (
    <div className={`fold fold-${height} ${className}`} data-fold>
      <div className="fold-body">{children}</div>
      <button type="button" className="fold-btn" aria-expanded="false" data-more={label} data-less={less}>{label}</button>
    </div>
  )
}

/** Intro: the short trust line and the long "Deck Builder in X" paragraph side by side, the long one clamped. */
export function SeoIntro({ secs }: { secs: Section[] }) {
  const [lead, ...rest] = secs as any[]
  if (!lead) return null
  const body = (s: any, light = false) => <>
    {s.heading ? <Heading b={{ ...s.heading, t: 'h2' }} className="font-display text-[clamp(1.44rem,2.46vw,1.92rem)] font-bold leading-[1.08] tracking-tight" /> : null}
    <div className="mt-4"><BlockList blocks={s.blocks.filter((b: Block) => b.t !== 'img')} light={light} /></div>
  </>
  return (
    <section className="bg-white">
      <div className={`mx-auto grid max-w-[1440px] gap-8 px-5 py-12 lg:px-10 lg:py-16 ${rest.length ? 'lg:grid-cols-[1fr_1.25fr] lg:gap-16' : ''}`}>
        {rest.length ? <div className="reveal">{body(lead)}</div> : null}
        {rest.length ? <Fold height="sm" className="reveal">{rest.map((s, i) => <div key={i} className={i ? 'mt-8' : ''}>{body(s)}</div>)}</Fold> : (
          <div className="reveal max-w-3xl">
            {lead.heading ? <Heading b={{ ...lead.heading, t: 'h2' }} className="font-display text-[clamp(1.44rem,2.46vw,1.92rem)] font-bold leading-[1.08] tracking-tight" /> : null}
            <Fold height="sm" className="mt-4"><BlockList blocks={lead.blocks.filter((b: Block) => b.t !== 'img')} /></Fold>
          </div>
        )}
      </div>
    </section>
  )
}

/** Our work: real photos in a tidy grid, under the page's own "OUR WORK" heading when it has one. */
export function SeoWork({ heading, area, skip, photos = SEO_WORK, noun = 'Decks we built' }: { heading?: Block; area: string; skip?: string; photos?: Photo[]; noun?: string }) {
  photos = photos.filter((p) => p.file !== skip).slice(0, 9)
  return (
    <section className="bg-ivory">
      <div className="mx-auto max-w-[1440px] px-5 py-12 lg:px-10 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>Recent projects</Eyebrow>
            {heading ? <Heading b={heading} className="mt-3 font-display text-[clamp(1.62rem,2.79vw,2.24rem)] font-bold uppercase leading-[1.05] tracking-tight" /> : <h2 className="mt-3 font-display text-[clamp(1.62rem,2.79vw,2.24rem)] font-bold leading-[1.05] tracking-tight">{noun} near {area}</h2>}
          </div>
          <a href={href('/gallery')} className="text-[14px] font-semibold text-bronze-dark hover:underline">See all projects →</a>
        </div>
        <div className="seo-grid mt-8">
          {photos.map((p, i) => (
            <figure key={p.file} className={`reveal overflow-hidden rounded-2xl bg-sand ${i === 0 ? 'seo-grid-big' : ''}`}>
              <img src={imgSrc(p.file)} alt={p.alt} width={p.w} height={p.h} loading="lazy" className="h-full w-full object-cover transition duration-700 hover:scale-[1.04]" />
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

/** The long SEO copy, folded. */
export function SeoMore({ title, secs, photos }: { title: string; secs: Section[]; photos: Photo[] }) {
  if (!secs.length) return null
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-[1100px] px-5 py-12 lg:px-10 lg:py-16">
        <Eyebrow>Local guide</Eyebrow>
        <p className="mt-3 font-display text-[clamp(1.44rem,2.46vw,1.92rem)] font-bold leading-[1.08] tracking-tight">{title}</p>
        <Fold className="mt-4">
          <Sections sections={secs} fallbackPhotos={photos} compact />
        </Fold>
      </div>
    </section>
  )
}

export { Btn, Arrow }
