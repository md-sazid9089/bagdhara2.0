import 'server-only'

import { unstable_cache } from 'next/cache'

import { contentVersion, SITE_TAG } from '@/hooks/revalidate'

import { fileUrl, originalUrl, toTrack, toVideo } from './content'
import { cms } from './payload'

async function loadPressKit() {
  const payload = await cms()
  const [kit, gallery, assets] = await Promise.all([
    payload.findGlobal({ slug: 'press-kit', depth: 2, overrideAccess: false }),
    payload.find({ collection: 'gallery', sort: 'order', depth: 1, pagination: false, overrideAccess: false }),
    payload.find({ collection: 'press-assets', sort: 'order', depth: 1, pagination: false, overrideAccess: false }),
  ])
  return {
    intro: kit.intro ?? '', biography: kit.biography ?? '', biographyBn: kit.biographyBn ?? '',
    // Related drafts arrive as bare IDs under the public rules, so only published records are objects.
    songs: (kit.selectedTracks ?? []).filter((item) => typeof item === 'object').map(toTrack),
    videos: (kit.videos ?? []).filter((item) => typeof item === 'object').map(toVideo),
    photos: gallery.docs.map((doc) => ({ id: doc.id, src: fileUrl(doc.photo), original: originalUrl(doc.photo), caption: doc.caption, credit: doc.credit ?? '' })).filter((item) => item.src),
    logos: assets.docs.filter((doc) => doc.kind === 'LOGO').map((doc) => ({ id: doc.id, src: fileUrl(doc.file), original: originalUrl(doc.file), title: doc.title })).filter((item) => item.src),
    coverage: assets.docs.filter((doc) => doc.kind === 'COVERAGE').map((doc) => ({ id: doc.id, title: doc.title, url: doc.url ?? '', publication: doc.publication ?? '' })),
  }
}
const cachedPressKit = unstable_cache(loadPressKit as (version: number) => ReturnType<typeof loadPressKit>, ['press-kit'], { tags: [SITE_TAG], revalidate: 300 })
export const getPressKit = () => cachedPressKit(contentVersion())
