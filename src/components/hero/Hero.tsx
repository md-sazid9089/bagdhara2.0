import type { SiteContent } from '@/types/content'

import { HeroWindows } from './HeroWindows'

export function Hero({ signs, windows, title }: { signs: SiteContent['signs']; windows: SiteContent['windows']; title: string }) {
  return (
    <section className="hero" id="top">
      {/* The metal of the coach is the largest picture on the first screen, and it is only named in the CSS. */}
      <link rel="preload" as="image" href="/assets/textures/coach-metal-phone.webp" media="(max-width: 760px)" fetchPriority="high" />
      <link rel="preload" as="image" href="/assets/textures/coach-metal.webp" media="(min-width: 761px)" fetchPriority="high" />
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
