import type { Concert, SiteContent } from '@/types/content'

const EVENT_STATUS: Partial<Record<Concert['status'], string>> = {
  SCHEDULED: 'EventScheduled', SOLD_OUT: 'EventScheduled', POSTPONED: 'EventPostponed', CANCELLED: 'EventCancelled',
}
const isoDuration = (value: string) => {
  const [minutes, seconds] = value.split(':').map(Number)
  return seconds === undefined ? undefined : `PT${minutes}M${seconds}S`
}

/** Facts for search engines, taken from published records only. Samples never appear here. */
export function structuredData(site: SiteContent, upcoming: Concert[], origin: string) {
  const full = (path: string) => new URL(path, origin).href
  const band = { '@id': `${origin}/#band` }
  const { album } = site
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'MusicGroup', ...band, name: 'Bagdhara', alternateName: 'বাগধারা', url: full('/'), description: site.settings.description,
        logo: full('/assets/brand/crest.webp'), sameAs: site.settings.social.map((link) => link.url),
        member: site.members.map((member) => ({ '@type': 'OrganizationRole', member: { '@type': 'Person', name: member.name }, roleName: member.role.en })),
      },
      ...(album ? [{
        '@type': 'MusicAlbum', name: album.title, ...(album.titleBn && { alternateName: album.titleBn }), ...(album.cover && { image: full(album.cover) }),
        byArtist: band, numTracks: site.tracks.length, ...(album.year && { datePublished: String(album.year) }),
        track: site.tracks.map((track) => ({ '@type': 'MusicRecording', name: track.title, ...(track.titleBn && { alternateName: track.titleBn }), duration: isoDuration(track.duration), byArtist: band })),
      }] : []),
      ...upcoming.filter((concert) => !concert.isSample).map((concert) => ({
        '@type': 'MusicEvent', name: `Bagdhara, ${concert.city.en}`, startDate: concert.date, performer: band,
        eventStatus: `https://schema.org/${EVENT_STATUS[concert.status] ?? 'EventScheduled'}`,
        location: { '@type': 'Place', name: concert.venue, address: concert.city.en },
        ...(concert.ticketUrl && { offers: { '@type': 'Offer', url: concert.ticketUrl, availability: `https://schema.org/${concert.status === 'SOLD_OUT' ? 'SoldOut' : 'InStock'}` } }),
      })),
      ...site.products.filter((product) => !product.isSample && product.variants.length > 0).map((product) => ({
        '@type': 'Product', name: product.name, description: product.text, brand: { '@type': 'Brand', name: 'Bagdhara' },
        ...(product.photos.length > 0 && { image: product.photos.map((photo) => full(photo.src)) }),
        offers: {
          '@type': 'Offer', price: product.price, priceCurrency: 'BDT', url: full('/#merch'),
          availability: `https://schema.org/${product.variants.some((variant) => variant.available) ? 'InStock' : 'OutOfStock'}`,
        },
      })),
    ],
  }
}
