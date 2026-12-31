import type { Metadata } from 'next'

import { Booking } from '@/components/booking/Booking'
import { Hero } from '@/components/hero/Hero'
import { Footer } from '@/components/layout/Footer'
import { Lineup } from '@/components/lineup/Lineup'
import { Live } from '@/components/live/Live'
import { Merch } from '@/components/merch/Merch'
import { Music } from '@/components/music/Music'
import { JourneyMotion } from '@/components/shared/JourneyMotion'
import { Story } from '@/components/story/Story'
import { Tour } from '@/components/tour/Tour'
import { isPastConcert } from '@/lib/rules'
import { env } from '@/lib/env'
import { footerLine } from '@/lib/footer-line'
import { structuredData } from '@/lib/structured-data'
import { getSite } from '@/services/content'

export const metadata: Metadata = { alternates: { canonical: '/' } }

export default async function Home() {
  const site = await getSite()
  // Decided on every visit, so a concert moves to "Previous shows" the day after it is played.
  const upcoming = site.concerts.filter((concert) => !isPastConcert(concert.date, concert.status))
  const previous = site.concerts.filter((concert) => isPastConcert(concert.date, concert.status)).reverse()
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(site, upcoming, env.NEXT_PUBLIC_SITE_URL)).replaceAll('<', '\\u003c') }} />
      <main id="content">
        <Hero signs={site.signs} windows={site.windows} title={site.settings.title} />
        {site.album && <Music album={site.album} tracks={site.tracks} />}
        <Tour upcoming={upcoming} previous={previous} copy={site.copy.tour} />
        {site.members.length > 0 && <Lineup members={site.members} heading={site.copy.lineup} team={site.settings.team} />}
        {site.milestones.length > 0 && <Story heading={site.copy.story} milestones={site.milestones} />}
        {site.videos.length > 0 && <Live videos={site.videos} copy={site.copy.live} />}
        <Merch products={site.products} heading={site.copy.merch} />
        <Booking copy={site.copy.booking} contact={site.settings.contact} />
      </main>
      <Footer content={site} line={footerLine(site)} />
      <JourneyMotion />
    </>
  )
}
