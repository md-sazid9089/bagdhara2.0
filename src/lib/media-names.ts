import { randomBytes } from 'node:crypto'
import path from 'node:path'

export const MEDIA_DIR = process.env.MEDIA_DIR || 'media'

/** `thumb` is for the dashboard. Phones get `medium` where a page offers it. The website shows `large` instead of a camera original. Both are made only for photos wider than this. */
export const IMAGE_SIZES = [
  { name: 'thumb', width: 320, height: undefined, withoutEnlargement: true },
  { name: 'medium', width: 720, height: undefined },
  { name: 'large', width: 2000, height: undefined },
] as const

/** poster.webp becomes poster-3f9a1c07b2.webp. The random part makes the name unique in every folder, bucket and database. */
export function uniqueName(name: string) {
  const { name: base, ext } = path.parse(path.basename(name.replaceAll('\\', '/')))
  return `${base.slice(0, 80) || 'file'}-${randomBytes(5).toString('hex')}${ext.toLowerCase()}`
}
export const originalName = (name: string) => name.replace(/-[0-9a-f]{10}(\.[^.]*)?$/, '$1')
