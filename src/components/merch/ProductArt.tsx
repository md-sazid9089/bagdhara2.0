import { PatchArt } from '@/components/artwork/PatchArt'
import { TeeArt } from '@/components/artwork/TeeArt'
import type { Product } from '@/types/content'

/** The approved illustration for a product, or its photo. */
export function ProductArt({ product }: { product: Product }) {
  if (product.artwork === 'tee') return <TeeArt />
  if (product.artwork === 'patch') return <PatchArt />
  if (product.artwork === 'cd') {
    return (
      <span className="pd-cd">
        <span className="pd-disc"><span className="art disc" aria-hidden="true" /></span>
        <span className="pd-sleeve"><span className="art cover" aria-hidden="true" /></span>
      </span>
    )
  }
  const photo = product.photos[0]
  return photo ? <img className="pd-shot" src={photo.src} alt="" loading="lazy" /> : <span />
}
