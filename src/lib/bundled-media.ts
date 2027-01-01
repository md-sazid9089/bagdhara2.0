import { originalName } from './media-names'

/**
 * The approved pictures that are part of the code. `pnpm seed` copies them into the media library under new names.
 * A serverless host without a bucket cannot keep those copies, so the same pictures are then served from /assets.
 * The smaller copies in public/assets/sizes were made by the media library itself.
 */
const ORIGINALS: Record<string, string> = Object.fromEntries([
  ...['band-friends', 'band-studio', 'nishshobdo', 'pantha', 'arafat', 'johny', 'zohad', 'live-phone-lights', 'live-proticchobi',
    'live-eto-bhebona', 'live-tomaro', 'live-bus-sohokari', 'album-cover', 'album-disc'].map((name) => [name, `/assets/images/${name}.webp`]),
  ...['crest', 'wordmark'].map((name) => [name, `/assets/brand/${name}.webp`]),
])

/** crest-3f9a1c07b2.webp and crest-3f9a1c07b2-320x320.webp are both found. Anything else is not part of the code. */
export function bundledMedia(filename: string): string | undefined {
  const [, stored, size] = /^(.+?-[0-9a-f]{10})(-\d+x\d+)?\.webp$/.exec(filename) ?? []
  if (!stored) return undefined
  const name = originalName(stored)
  const original = Object.hasOwn(ORIGINALS, name) ? ORIGINALS[name] : undefined
  return original && size ? `/assets/sizes/${name}${size}.webp` : original
}
