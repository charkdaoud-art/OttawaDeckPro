/* Owner-approved corrections to preserved Wix text (content/blocks.json stays untouched).
   Each entry names the exact original sentence; the build fails if the original ever changes, so nothing is replaced by accident.
   2027 consultation model: only statements that promised free on-site estimates or the old $349 design fee are corrected. */
import blocksJson from '../content/blocks.json'
import consultJson from '../content/collections/consultation.json'
import type { Block } from './parse'

const C = consultJson as { fee: number; credit: number; tax?: string }
const FEE = '$' + C.fee + ' ' + (C.tax || '+ HST'), CREDIT = '$' + C.credit

export const COPY_OVERRIDES: { path: string; i: number; from: string; to: string; why: string }[] = [
  {
    path: '/faq', i: 17,
    from: 'Yes! We provide free on-site estimates and digital proposals. You can book yours through our website or by calling 613-639-1744.',
    to: `Yes! We offer complimentary preliminary deck pricing through our online calculator and free phone consultations to help you understand your project options and approximate investment. If you're ready for detailed planning, our professional on-site design consultation is ${FEE} and includes personalized project recommendations, measurements, a detailed construction estimate, 2D plans and 3D renderings. Call 613-639-1744 or send us your project to get started.`,
    why: 'Promised free on-site estimates (2027 consultation model).',
  },
  {
    path: '/faq', i: 50,
    from: 'Yes! We offer a full 3D design consultation for $349, which includes three custom renderings of your space. If you move forward with Ottawa DeckPro for construction, we apply the fee toward your project, so the design ends up being free.',
    to: `Yes! Personalized 3D renderings are part of our ${FEE} professional on-site design consultation, together with a custom 2D layout and a detailed construction estimate. If you move forward with Ottawa DeckPro for construction, we apply a ${CREDIT} credit toward your construction contract.`,
    why: 'Old $349 design consultation replaced by the $99 consultation with a $200 construction credit (owner confirmed Nov 29 2026).',
  },
]

const raw = blocksJson as Record<string, Block[]>
export const BLOCKS: Record<string, Block[]> = Object.fromEntries(Object.entries(raw).map(([p, bl]) => [p, bl.map((b) => ({ ...b }))]))
for (const o of COPY_OVERRIDES) {
  const b = BLOCKS[o.path]?.[o.i]
  if (!b || b.x !== o.from) throw new Error(`copy override no longer matches ${o.path}[${o.i}]`)
  b.x = o.to
}
