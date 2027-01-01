import type { Metadata } from 'next'
import { Suspense } from 'react'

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
      {/* Each section starts up on its own, so a slow phone can answer a tap in between. */}
      <main id="content">
        <Hero signs={site.signs} windows={site.windows} title={site.settings.title} />
        {site.album && <Suspense><Music album={site.album} tracks={site.tracks} /></Suspense>}
        <Suspense><Tour upcoming={upcoming} previous={previous} copy={site.copy.tour} /></Suspense>
        {site.members.length > 0 && <Suspense><Lineup members={site.members} heading={site.copy.lineup} team={site.settings.team} /></Suspense>}
        {site.milestones.length > 0 && <Suspense><Story heading={site.copy.story} milestones={site.milestones} /></Suspense>}
        {site.videos.length > 0 && <Suspense><Live videos={site.videos} copy={site.copy.live} /></Suspense>}
        <Suspense><Merch products={site.products} heading={site.copy.merch} /></Suspense>
        <Suspense><Booking copy={site.copy.booking} contact={site.settings.contact} demo={site.demo} /></Suspense>
      </main>
      <Footer content={site} line={footerLine(site)} />
      {/* Last in line, because it moves parts of every section and each must be started first. */}
      <Suspense><JourneyMotion /></Suspense>
    </>
  )
}
