import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { after } from 'next/server'
import type { ReactNode } from 'react'

import { Nav } from '@/components/layout/Nav'
import { PageViews } from '@/components/layout/PageViews'
import { PlayerProvider } from '@/components/layout/PlayerProvider'
import { BagProvider } from '@/components/merch/BagProvider'
import { env } from '@/lib/env'
import { serverless } from '@/lib/host'
import { getSite } from '@/services/content'
import { maintainAfterVisit } from '@/services/idle-maintenance'

import '@/styles/site.css'

// Content comes from the cache, so pages stay fast and a build needs no database.
export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { settings, demo } = await getSite()
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
    title: { default: settings.title, template: '%s | Bagdhara' },
    description: settings.description,
    robots: settings.allowIndexing && !demo ? undefined : { index: false, follow: false },
    icons: { icon: '/assets/brand/crest-small.webp' },
    openGraph: { type: 'website', siteName: 'Bagdhara', title: settings.title, description: settings.description, images: [{ url: '/assets/images/live-proticchobi.webp', width: 1500, height: 1000, alt: 'Bagdhara on stage' }] },
    twitter: { card: 'summary_large_image' },
  }
}
export const viewport: Viewport = { themeColor: '#0F1D19', viewportFit: 'cover' }

/** Sections below the first screen, in page order. The same names are in refinements.css. */
const HELD = ['music', 'tour', 'lineup', 'story', 'live', 'merch', 'booking', 'foot']

// The train starts off-screen only when it can arrive. If the main script fails, CSS brings it in after 3 seconds.
const ARRIVE = `if(location.pathname==='/'&&!location.hash&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('arrive')`
// Pictures further down wait until the first screen has loaded, or until the visitor starts to scroll.
// The sections down there are laid out after that too, one at a time, so that a slow phone can answer a tap in between.
const EARLY = `{const r=document.documentElement,d=r.dataset;let begun=0;
const done=()=>{if('hold' in d){delete d.hold;dispatchEvent(new Event('laidout'))}};
const next=()=>{if(!d.hold)return done();d.hold=d.hold.split(' ').slice(1).join(' ');requestAnimationFrame(()=>setTimeout(next))};
const go=()=>{if(!begun){begun=1;r.classList.remove('early');next()}};
if(!location.hash&&!scrollY){r.classList.add('early');if(location.pathname==='/')d.hold='${HELD.join(' ')}';addEventListener('load',go,{once:true});
addEventListener('scroll',()=>{r.classList.remove('early');begun=1;done()},{once:true,passive:true});setTimeout(go,6000)}}`

export default async function Layout({ children }: { children: ReactNode }) {
  const { navigation, tracks, player, products, shop } = await getSite()
  if (serverless) after(maintainAfterVisit)
  const nonce = (await headers()).get('x-nonce') ?? undefined
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head><script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `${ARRIVE};${EARLY}` }} /></head>
      <body>
        <a className="skip" href="#content">Skip to content</a>
        <PlayerProvider tracks={tracks} config={player}>
          <BagProvider products={products} shop={shop}>
            <Nav items={navigation} />
            {children}
          </BagProvider>
        </PlayerProvider>
        <PageViews />
      </body>
    </html>
  )
}
