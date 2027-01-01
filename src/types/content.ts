/** What the public pages need. Components depend on these shapes, never on CMS records. */
export type Bilingual = { en: string; bn: string }
export type Link = { label: string; url: string }

export type HeroWindow = { id: number; src: string; srcSet?: string; fullSrc: string; alt: string; wide: boolean; focus: string }
export type Track = { id: number; title: string; titleBn: string; duration: string; src: string | null; youtubeId: string | null; links: Link[] }
export type Album = { year: number | null; title: string; titleBn: string; note: string; cover: string; coverAlt: string; disc: string | null; discAlt: string; links: Link[] }
export type PlayerConfig = { startId: number | null; autoplay: boolean; volume: number; songVolume: number }

export type Concert = {
  id: number
  date: string
  city: Bilingual
  region: 'bd' | 'abroad'
  venue: string
  mapUrl: string
  ticketUrl: string | null
  status: 'SCHEDULED' | 'SOLD_OUT' | 'POSTPONED' | 'CANCELLED' | 'COMPLETED'
  isSample: boolean
}

export type CharacterKey = 'lime' | 'purple' | 'cyan' | 'yellow' | 'pink'
export type Member = { id: number; name: string; role: Bilingual; bio: string; character: CharacterKey; photo: string; focus: string }

export type StoryPhoto = { src: string; alt: string; focus: string; zoom: number | null }
export type Milestone = { id: number; year: number; title: Bilingual; text: Bilingual; big: StoryPhoto; small: StoryPhoto }
export type LiveVideo = { id: number; title: string; titleBn: string; youtubeId: string; duration: string; photo: string }

export type Artwork = 'photo' | 'cd' | 'tee' | 'patch'
export type Variant = { id: number; label: string | null; available: number }
export type Product = {
  id: number
  slug: string
  name: string
  category: Bilingual
  text: string
  details: string | null
  price: number
  artwork: Artwork
  photos: { src: string; alt: string }[]
  variants: Variant[]
  isSample: boolean
}
export type Shop = {
  open: boolean
  onlinePayments: boolean
  delivery: { inside: number | null; outside: number | null }
  homeCity: string
  priceNote: string
  bagNote: string
}

export type NavItem = { label: string; labelBn: string; section: string }
export type SiteContent = {
  settings: {
    title: string
    description: string
    allowIndexing: boolean
    social: Link[]
    team: { name: string; text: string }[]
    contact: { phone: string | null; whatsapp: string | null; email: string | null }
  }
  copy: {
    tour: Bilingual & { sampleNote: string }
    lineup: Bilingual
    story: Bilingual
    live: Bilingual & { note: string }
    merch: Bilingual
    booking: Bilingual & { lede: string }
    footer: { motto: string; line: string }
  }
  navigation: NavItem[]
  signs: { left: string; middle: string; right: string }
  windows: HeroWindow[]
  album: Album | null
  tracks: Track[]
  player: PlayerConfig
  concerts: Concert[]
  members: Member[]
  milestones: Milestone[]
  videos: LiveVideo[]
  products: Product[]
  shop: Shop
  demo: boolean
}
