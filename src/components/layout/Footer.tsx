import Link from 'next/link'

import { FooterBloom } from '@/components/artwork/FooterBloom'
import type { SiteContent } from '@/types/content'

import { MotionToggle } from './MotionToggle'

export function Footer({ content, line }: { content: SiteContent; line: string }) {
  return (
    <footer className="foot">
      <FooterBloom />
      <div className="seal"><span className="art crest" role="img" aria-label="Bagdhara crest" /></div>
      <div className="side">
        <div className="roof" />
        <p className="paint big" lang="bn">{content.copy.footer.motto}</p>
        <div className="stripes" />
        <div className="end">
          <p>{line}</p>
          <nav aria-label="Social">
            {content.settings.social.map((link) => (
              <a key={link.url} href={link.url} target="_blank" rel="noopener">{link.label}</a>
            ))}
            <Link href="/press-kit">Press kit</Link>
            <MotionToggle />
          </nav>
          <i className="end-mark" aria-hidden="true" />
        </div>
      </div>
    </footer>
  )
}
