import { preload } from 'react-dom'

import type { SiteContent } from '@/types/content'

import { HeroWindows } from './HeroWindows'

export function Hero({ signs, windows, title }: { signs: SiteContent['signs']; windows: SiteContent['windows']; title: string }) {
  preload('/assets/textures/coach-metal.webp', { as: 'image', fetchPriority: 'high' })
  return (
    <section className="hero" id="top">
      <h1 className="sr">{title}</h1>
      <div className="coach">
        <div className="hood" />
        <div className="signs" lang="bn">
          <p>{signs.left}</p>
          <p className="mid">{signs.middle}</p>
          <p>{signs.right}</p>
        </div>
        <HeroWindows windows={windows} />
        <span className="gleam" aria-hidden="true" />
        <div className="livery">
          <span className="ln" aria-hidden="true"><i /><i /></span>
          <div className="unit"><span className="art crest" role="img" aria-label="Bagdhara crest" /></div>
          <span className="ln r" aria-hidden="true"><i /><i /></span>
        </div>
      </div>
    </section>
  )
}
