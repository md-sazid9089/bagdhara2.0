import 'server-only'

import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import type { CollectionSlug } from 'payload'

import { contentVersion } from '@/hooks/revalidate'
import { MAX_PER_LINE } from '@/lib/constants'
import { bundledMedia } from '@/lib/bundled-media'
import { env, onlinePaymentsEnabled, uploadsPossible } from '@/lib/env'
import type { Album, Concert, LiveVideo, Product, SiteContent, StoryPhoto, Track } from '@/types/content'
import type * as Cms from '@/types/payload'

import { cms } from './payload'

type Upload = number | Cms.Media | null | undefined
const asDoc = <T extends object>(value: number | T | null | undefined): T | null => (value && typeof value === 'object' ? value : null)

/** Media paths stay relative, so they work on any host name. */
const relative = (url: string) => {
  const path = url.startsWith(env.NEXT_PUBLIC_SITE_URL) ? url.slice(env.NEXT_PUBLIC_SITE_URL.length) : url
  return (!uploadsPossible && bundledMedia(path.split('/').at(-1)!)) || path
}
/** The file to show. Very large photos have a smaller copy. */
export const fileUrl = (value: Upload): string => relative(asDoc(value)?.sizes?.large?.url || asDoc(value)?.url || '')
/** The file exactly as staff uploaded it, for downloads. */
export const originalUrl = (value: Upload): string => relative(asDoc(value)?.url ?? '')
/** Lets phones take the smaller copy, where there is one. */
const srcSet = (value: Upload): string | undefined => {
  const doc = asDoc(value)
  const small = doc?.sizes?.medium
  const width = doc?.sizes?.large?.width ?? doc?.width
  return small?.url && small.width && width ? `${relative(small.url)} ${small.width}w, ${fileUrl(doc)} ${width}w` : undefined
}
const alt = (value: Upload) => asDoc(value)?.alt ?? ''
const src = fileUrl
const links = (value: { platform: string; url: string }[] | null | undefined) =>
  (value ?? []).map((link) => ({ label: link.platform, url: link.url }))

export const toTrack = (doc: Cms.Track): Track => ({
  id: doc.id, title: doc.title, titleBn: doc.titleBn ?? '', duration: doc.duration ?? '',
  src: src(doc.audio) || null, youtubeId: doc.youtubeId ?? null, links: links(doc.streamingLinks),
})
export const toVideo = (doc: Cms.LiveVideo): LiveVideo => ({
  id: doc.id, title: doc.title, titleBn: doc.titleBn ?? '', youtubeId: doc.youtubeId, duration: doc.duration ?? '', photo: src(doc.photo),
})
const toAlbum = (doc: Cms.Album): Album => ({
  title: doc.title, titleBn: doc.titleBn ?? '', year: doc.year ?? null, note: doc.note ?? '', cover: src(doc.cover), coverAlt: alt(doc.cover),
  disc: src(doc.disc) || null, discAlt: alt(doc.disc), links: links(doc.streamingLinks),
})
const toConcert = (doc: Cms.Concert): Concert | null => {
  const venue = asDoc(doc.venue)
  if (!venue) return null
  const query = encodeURIComponent(`${venue.name} ${venue.city}`)
  return {
    id: doc.id, date: doc.date, city: { en: venue.city, bn: venue.cityBn ?? '' }, region: venue.region, venue: venue.name,
    mapUrl: venue.mapUrl || `https://www.google.com/maps/search/?api=1&query=${query}`,
    ticketUrl: doc.ticketUrl || null, status: doc.eventStatus, isSample: Boolean(doc.isSample),
  }
}
const photo = (value: Upload, focus?: string | null, zoom?: number | null): StoryPhoto => ({
  src: src(value), alt: alt(value), focus: focus || '50% 50%', zoom: zoom ?? null,
})

async function loadSite(): Promise<SiteContent> {
  const payload = await cms()
  // overrideAccess: false applies the public rules, so drafts and private fields cannot leak in.
  const list = <S extends CollectionSlug>(collection: S, sort = 'order') =>
    payload.find({ collection, sort, depth: 1, pagination: false, overrideAccess: false })
  const [settings, copy, navigation, hero, player, shop] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: false }),
    payload.findGlobal({ slug: 'section-copy', depth: 0, overrideAccess: false }),
    payload.findGlobal({ slug: 'navigation', depth: 0, overrideAccess: false }),
    payload.findGlobal({ slug: 'hero', depth: 0, overrideAccess: false }),
    payload.findGlobal({ slug: 'player-settings', depth: 0, overrideAccess: false }),
    payload.findGlobal({ slug: 'shop-settings', depth: 0, overrideAccess: false }),
  ])
  const [slides, albums, tracks, concerts, members, milestones, videos, products] = await Promise.all([
    list('hero-slides'), list('albums'), list('tracks'), list('concerts', 'date'),
    list('band-members'), list('story-milestones'), list('live-videos'), list('products'),
  ])
  // Stock levels are private. Only "how many can be bought" leaves the server.
  const variants = products.docs.length
    ? await payload.find({
        collection: 'product-variants', sort: 'order', depth: 0, pagination: false,
        where: { and: [{ product: { in: products.docs.map((doc) => doc.id) } }, { active: { equals: true } }] },
      })
    : { docs: [] }
  const album = albums.docs.find((doc) => doc.featured) ?? albums.docs[0]
  const pair = (value: { heading?: string | null; headingBn?: string | null } | undefined) => ({ en: value?.heading ?? '', bn: value?.headingBn ?? '' })

  return {
    settings: {
      title: settings.title ?? 'Bagdhara', description: settings.description ?? '', allowIndexing: Boolean(settings.allowIndexing),
      social: links(settings.socialLinks), team: (settings.team ?? []).map(({ name, text }) => ({ name, text })),
      contact: { phone: settings.contact?.phone || null, whatsapp: settings.contact?.whatsapp || null, email: settings.contact?.email || null },
    },
    copy: {
      tour: { ...pair(copy.tour), sampleNote: copy.tour?.sampleNote ?? '' },
      lineup: pair(copy.lineup), story: pair(copy.story),
      live: { ...pair(copy.live), note: copy.live?.note ?? '' },
      merch: pair(copy.merch), booking: { ...pair(copy.booking), lede: copy.booking?.lede ?? '' },
      footer: { motto: copy.footer?.motto ?? '', line: copy.footer?.line ?? '' },
    },
    navigation: (navigation.items ?? []).map((item) => ({ label: item.label, labelBn: item.labelBn ?? '', section: item.section })),
    signs: { left: hero.signs?.left ?? '', middle: hero.signs?.middle ?? '', right: hero.signs?.right ?? '' },
    windows: slides.docs.map((doc) => ({
      id: doc.id, src: src(doc.photo), srcSet: srcSet(doc.photo), fullSrc: src(doc.fullPhoto) || src(doc.photo), alt: doc.caption, wide: Boolean(doc.wide), focus: doc.focus || '50% 50%',
    })),
    album: album ? toAlbum(album) : null,
    tracks: tracks.docs.filter((doc) => album && (asDoc(doc.album)?.id ?? doc.album) === album.id).map(toTrack),
    player: {
      startId: typeof player.startTrack === 'number' ? player.startTrack : (player.startTrack?.id ?? null),
      autoplay: Boolean(player.autoplay), volume: player.volume ?? 0.3, songVolume: player.songVolume ?? 1,
    },
    concerts: concerts.docs.map(toConcert).filter((concert) => concert !== null),
    members: members.docs.map((doc) => ({
      id: doc.id, name: doc.name, role: { en: doc.role, bn: doc.roleBn ?? '' }, bio: doc.bio, character: doc.character, photo: src(doc.photo), focus: doc.focus || '50% 0%',
    })),
    milestones: milestones.docs.map((doc) => ({
      id: doc.id, year: doc.year, title: { en: doc.title, bn: doc.titleBn ?? doc.title }, text: { en: doc.text, bn: doc.textBn ?? doc.text },
      big: photo(doc.bigPhoto, doc.bigFocus), small: photo(doc.smallPhoto, doc.smallFocus, doc.smallZoom),
    })),
    videos: videos.docs.map(toVideo),
    products: products.docs.map((doc): Product => ({
      id: doc.id, slug: doc.slug ?? String(doc.id), name: doc.name, category: { en: doc.category, bn: doc.categoryBn ?? '' }, text: doc.text, details: doc.details ?? null,
      price: doc.price, artwork: doc.artwork, isSample: Boolean(doc.isSample),
      photos: (doc.photos ?? []).map((item) => ({ src: src(item), alt: alt(item) })).filter((item) => item.src),
      variants: variants.docs.filter((variant) => variant.product === doc.id).map((variant) => ({
        id: variant.id, label: variant.label || null, available: Math.max(0, Math.min(MAX_PER_LINE, variant.stock)),
      })),
    })),
    shop: {
      open: Boolean(shop.checkoutOpen), onlinePayments: onlinePaymentsEnabled,
      delivery: { inside: shop.deliveryInside ?? null, outside: shop.deliveryOutside ?? null },
      homeCity: shop.homeCity || 'Chattogram', priceNote: shop.priceNote ?? '', bagNote: shop.bagNote ?? '',
    },
    demo: env.DEMO_CONTENT,
  }
}

/** Cached until someone publishes a change. The time limit only covers changes made outside the app. */
const cachedSite = unstable_cache(loadSite as (version: string) => Promise<SiteContent>, ['site-content', String(env.DEMO_CONTENT), String(onlinePaymentsEnabled)], { revalidate: 300 })
export const getSite = cache(async () => cachedSite(await contentVersion(await cms())))
