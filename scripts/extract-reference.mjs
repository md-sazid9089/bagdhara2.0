/**
 * Extracts every embedded asset from the approved reference HTML into static
 * files. Bytes are written unchanged, so the artwork stays identical.
 * Usage: node scripts/extract-reference.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const NAMES = [
  'fonts/archivo.woff2',
  'fonts/anek-bangla-heading.woff2',
  'fonts/noto-sans-bengali.woff2',
  'fonts/sign.woff2',
  'fonts/atma-paint.woff2',
  'textures/roof-steel.webp',
  'textures/hood.webp',
  'textures/window-bar.webp',
  'textures/coach-metal.webp',
  'textures/worn-mask.webp',
  'textures/paper-grain.png',
  'brand/crest-small.webp',
  'brand/wordmark.webp',
  'images/band-friends.webp',
  'images/nishshobdo.webp',
  'images/pantha.webp',
  'images/arafat.webp',
  'images/band-studio.webp',
  'images/live-phone-lights.webp',
  'images/johny.webp',
  'images/zohad.webp',
  'illustrations/lineup-characters.webp',
  'illustrations/truck.webp',
  'images/live-proticchobi.webp',
  'images/live-eto-bhebona.webp',
  'images/live-tomaro.webp',
  'images/live-bus-sohokari.webp',
  'illustrations/canopy.webp',
  'illustrations/station.webp',
  'brand/crest.webp',
  'images/album-cover.webp',
  'images/album-disc.webp',
]

const html = readFileSync('reference/bagdhara-complete-website.html', 'utf8')
const pattern = /data:[a-z]+\/[\w.+-]+(?:;[\w=-]+)*;base64,([A-Za-z0-9+/=]+)/g
let index = 0
for (const [, base64] of html.matchAll(pattern)) {
  const file = join('public/assets', NAMES[index++])
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, Buffer.from(base64, 'base64'))
}
if (index !== NAMES.length) throw new Error(`Expected ${NAMES.length} assets, found ${index}`)
console.log(`Extracted ${index} assets to public/assets`)
