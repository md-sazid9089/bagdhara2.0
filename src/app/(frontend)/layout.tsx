import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import { Nav } from '@/components/layout/Nav'
import { PageViews } from '@/components/layout/PageViews'
import { PlayerProvider } from '@/components/layout/PlayerProvider'
import { BagProvider } from '@/components/merch/BagProvider'
import { env } from '@/lib/env'
import { getSite } from '@/services/content'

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
    openGraph: { type: 'website', siteName: 'Bagdhara', title: settings.title, description: settings.description, images: ['/assets/images/live-proticchobi.webp'] },
  }
}
export const viewport: Viewport = { themeColor: '#0F1D19', viewportFit: 'cover' }

// The train starts off-screen only when it can arrive. If the main script fails, CSS brings it in after 3 seconds.
const ARRIVE = `if(location.pathname==='/'&&!location.hash&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('arrive')`

export default async function Layout({ children }: { children: ReactNode }) {
  const { navigation, tracks, player, products, shop } = await getSite()
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head><script dangerouslySetInnerHTML={{ __html: ARRIVE }} /></head>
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
