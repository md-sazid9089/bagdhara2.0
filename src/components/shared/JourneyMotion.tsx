'use client'

import { useEffect } from 'react'

import { gsap } from '@/lib/client/gsap'
import { motionScope } from '@/lib/client/motion'

/** Scroll animations shared by the whole journey: headings, disc, stage lights, products and crest. */
export function JourneyMotion() {
  useEffect(
    () =>
      motionScope(({ phone }) => {
        const has = (selector: string) => document.querySelector(selector) !== null
        gsap.utils.toArray<HTMLElement>('main .bi').forEach((heading) => {
          gsap.from(heading.children, { clipPath: 'inset(-30% 100% -30% 0%)', duration: 0.9, ease: 'power3.inOut', stagger: 0.14, clearProps: 'clipPath', scrollTrigger: { trigger: heading, start: 'top 94%', once: true } })
        })
        if (has('.record')) {
          gsap.fromTo('.record .cd', { xPercent: -30, rotation: -80 }, { xPercent: 0, rotation: 0, ease: 'none', scrollTrigger: { trigger: '.record', start: 'top 85%', end: 'top 25%', scrub: 0.6 } })
        }
        if (!phone && has('.beams')) {
          gsap.fromTo('.beams i', { rotation: (i: number) => [-13, 3, 15][i]! }, { rotation: (i: number) => [-3, -6, 5][i]!, ease: 'none', scrollTrigger: { trigger: '.live', start: 'top bottom', end: 'bottom top', scrub: 0.8 } })
        }
        if (has('.pd')) {
          gsap.from('.pd', { y: 46, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.pd-list', start: 'top 86%', once: true } })
        }
        if (phone) {
          gsap.from('.bloom', { scale: 0.55, rotation: -14, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top 88%', end: 'top 20%', scrub: 0.6 } })
        } else {
          gsap.utils.toArray<HTMLElement>('.rg').forEach((ring, i) => {
            gsap.from(ring, { rotation: i % 2 ? 26 : -26, scale: 0.5, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: `top ${88 - i * 7}%`, end: `top ${46 - i * 8}%`, scrub: 0.8 } })
          })
        }
        gsap.from('.big', { yPercent: 40, opacity: 0, duration: 0.9, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: '.side', start: 'top 92%', once: true } })
        gsap.from('.seal', { rotation: -70, scale: 0.8, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top 90%', end: 'top 25%', scrub: 0.8 } })
      }),
    [],
  )
  return null
}
