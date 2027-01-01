'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'

import { ArrowIcon } from '@/components/shared/Icons'
import { Modal, type ModalHandle } from '@/components/shared/Modal'
import { useAfterLoad } from '@/lib/client/after-load'
import { gsap, withGsap } from '@/lib/client/gsap'
import { canAnimate } from '@/lib/client/motion'
import type { HeroWindow } from '@/types/content'

import { mountCarousel, type Carousel } from './carousel'

/** The second half of the windows sits to the left of the first one, so the group photo opens in the centre. */
function layout(windows: HeroWindow[]) {
  const firstBefore = Math.ceil(windows.length / 2)
  const before = windows.slice(firstBefore)
  const wide = before.filter((item) => item.wide).length + (windows[0]?.wide ? 0.5 : 0)
  const narrow = before.filter((item) => !item.wide).length + (windows[0]?.wide ? 0 : 0.5)
  const marginLeft = `calc(50vw - var(--w)*${wide} - var(--p)*${narrow} - var(--g)*${before.length})`
  return { firstBefore, style: { marginLeft } as CSSProperties }
}

export function HeroWindows({ windows }: { windows: HeroWindow[] }) {
  const root = useRef<HTMLDivElement>(null)
  const carousel = useRef<Carousel | null>(null)
  const lightbox = useRef<ModalHandle>(null)
  const photo = useRef<HTMLImageElement>(null)
  const swipe = useRef<{ x: number | null; at: number }>({ x: null, at: -1e9 })
  const [index, setIndex] = useState(0)
  const loaded = useAfterLoad()
  const [halted, setHalted] = useState(false)
  const { firstBefore, style } = layout(windows)

  useEffect(() => withGsap(() => {
    carousel.current = mountCarousel(root.current!, (chosen) => {
      setIndex(chosen)
      lightbox.current?.show()
      if (photo.current) gsap.set(photo.current, { x: 0, opacity: 1 })
    })
    return () => carousel.current?.destroy()
  }), [])

  const step = (direction: number) => {
    setIndex((value) => (value + direction + windows.length) % windows.length)
    if (canAnimate()) gsap.fromTo(photo.current, { x: direction * 70, opacity: 0 }, { x: 0, opacity: 1, duration: 0.38, ease: 'power3.out', overwrite: true })
  }
  const fit = (image: HTMLImageElement) => { image.style.width = `${Math.min(image.naturalWidth * 1.7, innerWidth)}px` }
  const current = windows[index]

  return (
    <>
      <div className="windows" role="group" aria-label="Band photos in the train windows" ref={root}>
        <div className="cars" style={style}>
          {windows.map((item, i) => (
            <button key={item.id} type="button" className={`win${item.wide ? ' wide' : ''}${i >= firstBefore ? ' pre' : ''}`} aria-label={`Open photo: ${item.alt}`}>
              <span className="blind" aria-hidden="true" />
              <span className="view"><img src={item.src} srcSet={item.srcSet} sizes="(max-aspect-ratio: 1/1) 92vw, 1200px" alt="" draggable={false} style={{ objectPosition: item.focus }} loading={i === 0 || loaded ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'low'} /></span>
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="halt" aria-pressed={halted} aria-label={halted ? 'Start the moving windows' : 'Pause the moving windows'} onClick={() => { setHalted(!halted); carousel.current?.halt(!halted) }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path className="a" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" /><path className="b" d="M8 4.8v14.4L19.5 12z" /></svg>
      </button>
      <Modal
        ref={lightbox} kind="lightbox" className="lb" aria-label="Band photos"
        onOpened={(dialog) => dialog.querySelector<HTMLElement>('.lb-x')?.focus()}
        onClosed={() => carousel.current?.rest(1600)}
        onClick={(event) => { if (performance.now() - swipe.current.at < 400) event.preventDefault() }}
        onKeyDown={(event) => {
          const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
          if (direction) { event.preventDefault(); step(direction) }
        }}
        onPointerDown={(event) => { swipe.current.x = (event.target as Element).closest('button') ? null : event.clientX }}
        onPointerUp={(event) => {
          const { x } = swipe.current
          swipe.current.x = null
          if (x === null || Math.abs(event.clientX - x) <= 45) return
          step(event.clientX < x ? 1 : -1)
          swipe.current.at = performance.now()
        }}
      >
        {current && <img ref={photo} src={current.fullSrc} alt={current.alt} loading="lazy" draggable={false} onLoad={(event) => fit(event.currentTarget)} />}
        <p role="status">{current && `${current.alt} (${index + 1} of ${windows.length})`}</p>
        <button type="button" className="x lb-x" data-close aria-label="Close photos">×</button>
        <button type="button" className="x lb-p" aria-label="Previous photo" onClick={() => step(-1)}><ArrowIcon back /></button>
        <button type="button" className="x lb-n" aria-label="Next photo" onClick={() => step(1)}><ArrowIcon /></button>
      </Modal>
    </>
  )
}
