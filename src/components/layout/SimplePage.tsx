import type { ReactNode } from 'react'

import { footerLine } from '@/lib/footer-line'
import { getSite } from '@/services/content'

import { Footer } from './Footer'

export async function SimplePage({ children }: { children: ReactNode }) {
  const site = await getSite()
  return (
    <>
      <main id="content" className="page">{children}</main>
      <Footer content={site} line={footerLine(site)} />
    </>
  )
}
