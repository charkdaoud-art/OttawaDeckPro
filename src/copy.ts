/* Owner-approved corrections to preserved Wix text (content/blocks.json stays untouched).
   Each entry names the exact original sentence; the build fails if the original ever changes, so nothing is replaced by accident.
   Complimentary consultation model (Nov 29 2026): the FAQ answers on estimates and the old $349 design fee are updated. */
import blocksJson from '../content/blocks.json'
import type { Block } from './parse'


export const COPY_OVERRIDES: { path: string; i: number; from: string; to: string; why: string }[] = [
  {
    path: '/faq', i: 17,
    from: 'Yes! We provide free on-site estimates and digital proposals. You can book yours through our website or by calling 613-639-1744.',
    to: 'Yes! Ottawa Deck Pro offers complimentary preliminary pricing, initial project consultations and professional on-site design consultations. Our team first discusses your project and approximate budget so we can give you the most relevant recommendations for your outdoor space. Call 613-639-1744 or send us your project to get started.',
    why: 'Complimentary consultation model (owner, Nov 29 2026).',
  },
  {
    path: '/faq', i: 50,
    from: 'Yes! We offer a full 3D design consultation for $349, which includes three custom renderings of your space. If you move forward with Ottawa DeckPro for construction, we apply the fee toward your project, so the design ends up being free.',
    to: 'Yes. Our complimentary professional project planning process includes realistic 3D renderings, together with a custom 2D layout and a detailed construction estimate, to help you visualize your new outdoor space before construction begins.',
    why: 'Old $349 design consultation replaced by the complimentary professional design consultation (owner, Nov 29 2026).',
  },
]

const raw = blocksJson as Record<string, Block[]>
export const BLOCKS: Record<string, Block[]> = Object.fromEntries(Object.entries(raw).map(([p, bl]) => [p, bl.map((b) => ({ ...b }))]))
for (const o of COPY_OVERRIDES) {
  const b = BLOCKS[o.path]?.[o.i]
  if (!b || b.x !== o.from) throw new Error(`copy override no longer matches ${o.path}[${o.i}]`)
  b.x = o.to
}
