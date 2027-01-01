/**
 * Fills an empty database with the content of the approved HTML reference.
 * Running it again changes nothing that already exists.
 *   pnpm seed          verified content only
 *   pnpm seed:demo    also adds the sample concerts and sample products
 */
import path from 'node:path'

import config from '@payload-config'
import { getPayload, type CollectionSlug, type Where } from 'payload'

import { slugify } from '@/collections/shared'

import reference from './reference-content.json'

const demo = process.env.SEED_DEMO === 'true'
const payload = await getPayload({ config })
const published = { _status: 'published' } as const
let created = 0

async function once<T extends { id: number }>(collection: CollectionSlug, where: Where, make: () => Promise<object> | object): Promise<T> {
  const found = await payload.find({ collection, where, limit: 1, depth: 0, draft: true })
  if (found.docs[0]) return found.docs[0] as unknown as T
  created++
  return (await payload.create({ collection, data: (await make()) as never, depth: 0 })) as unknown as T
}

const PHOTOS: Record<string, [folder: string, alt: string]> = {
  'band-friends': ['images', 'Four members of Bagdhara laughing together'],
  'band-studio': ['images', 'Four members of the band sitting against a red wall'],
  nishshobdo: ['images', 'Nishshobdo playing a red electric guitar'],
  pantha: ['images', 'Pantha Singha at the drums'],
  arafat: ['images', 'Arafat Bosnia at the keyboard'],
  johny: ['images', 'G.M. Faruk Johny on bass'],
  zohad: ['images', 'Kazi Zohad Yazdani singing with an acoustic guitar'],
  'live-phone-lights': ['images', 'On stage in front of phone lights'],
  'live-proticchobi': ['images', 'Kazi Zohad Yazdani on stage with an acoustic guitar'],
  'live-eto-bhebona': ['images', 'Nishshobdo on stage with a red electric guitar'],
  'live-tomaro': ['images', 'The band on stage'],
  'live-bus-sohokari': ['images', 'The band on stage'],
  'album-cover': ['images', 'Pochish Bochhor album cover: a green train coach'],
  'album-disc': ['images', 'The album CD, printed with four cartoon portraits'],
  crest: ['brand', 'Bagdhara crest'],
  wordmark: ['brand', 'Bagdhara wordmark'],
}
const media: Record<string, number> = {}
for (const [name, [folder, alt]] of Object.entries(PHOTOS)) {
  // A first build could store crest.webp as crest-1.webp.
  const alike = await payload.find({ collection: 'media', where: { originalFilename: { contains: name } }, sort: 'id', pagination: false })
  const found = alike.docs.find(({ originalFilename }) => new RegExp(`^${name}(-\\d+)?\\.webp$`).test(originalFilename ?? ''))
  if (!found) created++
  media[name] = (found ?? (await payload.create({ collection: 'media', data: { alt }, filePath: path.resolve('public/assets', folder, `${name}.webp`) }))).id
}

for (const [i, item] of reference.windows.entries()) {
  await once('hero-slides', { caption: { equals: item.caption } }, () => ({
    caption: item.caption, photo: media[item.photo], fullPhoto: item.full ? media[item.full] : null, wide: item.wide, focus: item.focus, order: i + 1, ...published,
  }))
}

const album = await once('albums', { slug: { equals: 'pochish-bochhor' } }, () => ({
  title: 'Pochish Bochhor', titleBn: 'পঁচিশ বছর', year: 2024, note: 'The debut album from 2024. The title means twenty-five years. Nine songs.',
  cover: media['album-cover'], disc: media['album-disc'], featured: true, order: 1, ...published,
}))
const tracks: Record<string, number> = {}
for (const [i, item] of reference.tracks.entries()) {
  tracks[item.title] = (await once('tracks', { slug: { equals: slugify(item.title) } }, () => ({ ...item, album: album.id, order: i + 1, ...published }))).id
}
for (const [i, item] of reference.members.entries()) {
  await once('band-members', { slug: { equals: slugify(item.name) } }, () => ({ ...item, photo: media[item.photo], order: i + 1, ...published }))
}

const STORY_PHOTOS: Record<string, { photo: string; focus: string; smallFocus?: string; smallZoom?: number }> = {
  friends: { photo: 'band-friends', focus: '50% 30%' },
  studio: { photo: 'band-studio', focus: '50% 100%', smallZoom: 122 },
  stage: { photo: 'live-proticchobi', focus: '42% 40%', smallFocus: '40% 30%' },
  cover: { photo: 'album-cover', focus: '50% 30%' },
}
for (const [i, { big, small, ...item }] of reference.milestones.entries()) {
  const large = STORY_PHOTOS[big]!
  const little = STORY_PHOTOS[small]!
  await once('story-milestones', { year: { equals: item.year } }, () => ({
    ...item, bigPhoto: media[large.photo], bigFocus: large.focus, smallPhoto: media[little.photo], smallFocus: little.smallFocus ?? little.focus, smallZoom: little.smallZoom, order: i + 1, ...published,
  }))
}
const videoPhotos = ['live-proticchobi', 'live-eto-bhebona', 'live-tomaro', 'live-bus-sohokari']
const videos: number[] = []
for (const [i, item] of reference.videos.entries()) {
  videos.push((await once('live-videos', { youtubeId: { equals: item.youtubeId } }, () => ({ ...item, slug: `${item.title} live`, photo: media[videoPhotos[i]!], order: i + 1, ...published }))).id)
}
for (const [i, name] of ['band-friends', 'band-studio', 'live-proticchobi'].entries()) {
  const caption = PHOTOS[name]![1]
  await once('gallery', { caption: { equals: caption } }, () => ({ caption, photo: media[name], order: i + 1, ...published }))
}
for (const [i, [title, name]] of ([['Crest', 'crest'], ['Wordmark', 'wordmark']] as const).entries()) {
  await once('press-assets', { title: { equals: title } }, () => ({ title, kind: 'LOGO', file: media[name], order: i + 1, ...published }))
}

// Globals are filled only while they are still empty, so edits made in the admin panel are never replaced.
const settings = await payload.findGlobal({ slug: 'site-settings' })
if (!settings.title) {
  await payload.updateGlobal({ slug: 'site-settings', data: {
    title: 'Bagdhara, Bangla folk meets rock', description: 'Official website of Bagdhara, a folk-rock band from Bangladesh.', allowIndexing: false,
    socialLinks: [
      { platform: 'YouTube', url: 'https://www.youtube.com/@BagdharaBand' },
      { platform: 'Facebook', url: 'https://www.facebook.com/bagdharaband' },
      { platform: 'Instagram', url: 'https://www.instagram.com/Bagdhara.official' },
    ],
    team: [{ name: 'Reduanul Islam Maruf', text: 'manages the band.' }, { name: 'Ariyan Hasan', text: 'runs live sound.' }],
  } })
  await payload.updateGlobal({ slug: 'hero', data: { signs: { left: 'বগি নং ৭', middle: 'এই যে দুনিয়া', right: '২০১৩' } } })
  await payload.updateGlobal({ slug: 'navigation', data: { items: reference.navigation as never } })
  await payload.updateGlobal({ slug: 'player-settings', data: { startTrack: tracks['Ei Je Dunia'], autoplay: true, volume: 0.3, songVolume: 1 } })
  await payload.updateGlobal({ slug: 'section-copy', data: {
    tour: { heading: 'On tour', headingBn: 'সামনের শো', sampleNote: 'These dates and venues come from the current site. The band has not confirmed them.' },
    lineup: { heading: 'THE LINEUP', headingBn: 'সহযাত্রী' },
    story: { heading: 'Our story', headingBn: 'আমাদের গল্প' },
    live: { heading: 'Live in Chattogram', headingBn: 'চট্টগ্রামে লাইভ', note: 'Filmed live at Shaityoprobaho. The photos come from the current site, not from these videos.' },
    merch: { heading: 'Merch', headingBn: 'দোকান' },
    booking: { heading: 'Bring us to your town', headingBn: 'তোমার শহরে', lede: 'University event, concert or festival. Tell us the date and the place.' },
    footer: { motto: 'কোনো সমস্যা নাই' },
  } })
  await payload.updateGlobal({ slug: 'press-kit', data: {
    intro: 'Photographs, logos, songs and live videos for media and event organizers.',
    // Both texts are the approved story, joined without changes.
    biography: reference.milestones.map((item) => item.text).join('\n\n'),
    biographyBn: reference.milestones.map((item) => item.textBn).join('\n\n'),
    selectedTracks: ['Ei Je Dunia', 'Pochish Bochhor', 'Bus Sohokari'].map((title) => tracks[title]!), videos,
  } })
}

if (demo) {
  for (const [i, item] of reference.concerts.entries()) {
    const { venue: name, date, ...place } = item
    const venue = await once('venues', { slug: { equals: slugify(name) } }, () => ({ name, ...place, ...published }))
    await once('concerts', { slug: { equals: slugify(`sample ${item.city} ${date}`) } }, () => ({
      title: `Sample: ${item.city}`, slug: `sample ${item.city} ${date}`, date: `${date}T12:00:00.000Z`, venue: venue.id, eventStatus: 'SCHEDULED', isPublic: true, isSample: true, order: i + 1, ...published,
    }))
  }
  for (const [i, item] of reference.products.entries()) {
    const { id, sizes, bn, ...rest } = item as typeof item & { sizes?: string[] }
    const product = await once('products', { slug: { equals: slugify(item.name) } }, () => ({ ...rest, categoryBn: bn, artwork: id, isSample: true, order: i + 1, ...published }))
    for (const [n, size] of (sizes ?? [null]).entries()) {
      const sku = `SAMPLE-${id}${size ? `-${size}` : ''}`.toUpperCase()
      await once('product-variants', { sku: { equals: sku } }, () => ({ product: product.id, sku, label: size, stock: 20, lowStockAt: 5, active: true, order: n + 1 }))
    }
  }
  const shop = await payload.findGlobal({ slug: 'shop-settings' })
  if (!shop.priceNote) {
    // Sample delivery charges, for development only.
    await payload.updateGlobal({ slug: 'shop-settings', data: { ...reference.shop, checkoutOpen: true, deliveryInside: 60, deliveryOutside: 120, homeCity: 'Chattogram' } })
  }
}

payload.logger.info(`Seed finished. ${created} records created${demo ? ', samples included' : ''}.`)
process.exit(0)
