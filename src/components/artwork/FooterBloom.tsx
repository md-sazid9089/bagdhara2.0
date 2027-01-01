import type { CSSProperties } from 'react'

/** How far each ring reaches from the centre of the 1600 by 940 drawing, as in the files. */
const rings = [330, 412, 515, 1070]
const box = (reach: number): CSSProperties => ({
  left: `${(800 - reach) / 16}%`,
  top: `${(470 - reach) / 9.4}%`,
  width: `${reach / 8}%`,
  height: `${reach / 4.7}%`,
})

/** Four rings of painted petals behind the crest. Static artwork from the approved reference. */
export function FooterBloom() {
  return (
    <div className="bloom" aria-hidden="true">
      {rings.map((reach, i) => <img key={reach} className="rg" src={`/assets/illustrations/bloom-${i + 1}.svg`} alt="" loading="lazy" decoding="async" style={box(reach)} />)}
    </div>
  )
}
