import { StoryLandscape } from '@/components/artwork/StoryLandscape'
import { StorySign } from '@/components/artwork/StorySign'
import { StoryTruck } from '@/components/artwork/StoryTruck'
import type { Bilingual, Milestone, StoryPhoto } from '@/types/content'

import { StoryMotion } from './StoryMotion'

const bengali = (year: number) => String(year).replace(/\d/g, (digit) => '০১২৩৪৫৬৭৮৯'[Number(digit)]!)
const Both = ({ en, bn }: Bilingual) => <><span data-bn="">{bn}</span><span data-en="" lang="en">{en}</span></>

const Photo = ({ photo, size }: { photo: StoryPhoto; size: 'big' | 'small' }) => (
  <figure className={`st-${size}`}>
    <span className="st-ph" role="img" aria-label={photo.alt} data-src={photo.src} style={{ backgroundPosition: photo.focus, backgroundSize: photo.zoom ? `${photo.zoom}%` : undefined }} />
  </figure>
)

export function Story({ heading, milestones }: { heading: Bilingual; milestones: Milestone[] }) {
  return (
    <section className="story" id="story" lang="bn" aria-labelledby="st-h" style={{ '--chapters': milestones.length } as React.CSSProperties}>
      <div className="st-view">
        <div className="st-main">
          <div className="st-top">
            <h2 id="st-h"><Both {...heading} /></h2>
            <button type="button" className="st-lang" lang="en">English</button>
          </div>
          <div className="st-list">
            {milestones.map((milestone) => (
              <article className="st-ch" key={milestone.id}>
                <div className="st-txt">
                  <h3>
                    <span className="st-when"><Both en={String(milestone.year)} bn={bengali(milestone.year)} /> </span>
                    <Both {...milestone.title} />
                  </h3>
                  <p data-bn="">{milestone.text.bn}</p>
                  <p data-en="" lang="en">{milestone.text.en}</p>
                </div>
                <div className="st-pics"><Photo photo={milestone.big} size="big" /><Photo photo={milestone.small} size="small" /></div>
              </article>
            ))}
          </div>
        </div>
        <StoryLandscape />
        <StorySign milestones={milestones} />
        <div className="st-road" aria-hidden="true" />
        <StoryTruck />
      </div>
      <StoryMotion />
    </section>
  )
}
