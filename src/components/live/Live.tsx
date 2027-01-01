'use client'

import { useEffect, useRef, useState } from 'react'

import { usePlayer } from '@/components/layout/PlayerProvider'
import { Heading } from '@/components/shared/Heading'
import { gsap, withGsap } from '@/lib/client/gsap'
import { motion } from '@/lib/client/motion'
import type { LiveVideo, SiteContent } from '@/types/content'

const watch = (video: LiveVideo) => `https://www.youtube.com/watch?v=${video.youtubeId}`
const plainClick = (event: React.MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey

export function Live({ videos, copy }: { videos: LiveVideo[]; copy: SiteContent['copy']['live'] }) {
  const { player } = usePlayer()
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState<number | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const reel = useRef<HTMLUListElement>(null)
  const shown = useRef(0)
  const layer = useRef(1)
  const pressed = useRef(0)
  const touchX = useRef<number | null>(null)
  const current = videos[index]!
  const isPhone = () => matchMedia('(max-width:760px)').matches

  // Music and video never sound together: starting a song closes the video.
  useEffect(() => player?.subscribe(() => { if (player.state.playing || player.state.loading) setPlaying(null) }), [player])

  // Each photo wipes over the last one, up or down the list.
  useEffect(() => {
    if (shown.current === index) return
    const down = index > shown.current
    shown.current = index
    const image = frame.current!.querySelectorAll('img')[index]!
    image.style.zIndex = String(++layer.current)
    frame.current!.querySelector<HTMLElement>('.btn')!.style.zIndex = String(layer.current + 1)
    return withGsap(() => void gsap.fromTo(image, { visibility: 'visible', clipPath: down ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)', scale: 1.12 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: motion.reduced ? 0 : 0.75, ease: 'power3.inOut', overwrite: true }))
  }, [index])

  const select = (next: number) => { if (next !== index && playing === null) setIndex(next) }
  const play = (next: number) => {
    player?.pause(false)
    setIndex(next)
    setPlaying(next)
  }
  const slideTo = (next: number) => {
    const list = reel.current!
    const item = list.children[next] as HTMLElement
    list.scrollTo({ left: item.offsetLeft - list.offsetLeft - (list.clientWidth - item.offsetWidth) / 2, behavior: motion.reduced ? 'instant' : 'smooth' })
  }
  const onReelScroll = () => {
    if (!isPhone()) return
    const list = reel.current!
    const middle = list.scrollLeft + list.clientWidth / 2
    const distances = [...list.children].map((item) => Math.abs((item as HTMLElement).offsetLeft - list.offsetLeft + (item as HTMLElement).offsetWidth / 2 - middle))
    const nearest = distances.indexOf(Math.min(...distances))
    if (nearest === index) return
    setPlaying(null)
    setIndex(nearest)
  }

  return (
    <section className="sec live" id="live">
      <div className="beams" aria-hidden="true"><i /><i /><i /></div>
      <Heading en={copy.en} bn={copy.bn} />
      <div className="stage">
        <div className="frame-box" ref={frame}>
          <a
            className="frame" href={watch(current)} target="_blank" rel="noopener" aria-label={`Play ${current.title} live`} hidden={playing !== null}
            onClick={(event) => { if (plainClick(event)) { event.preventDefault(); play(index) } }}
            onTouchStart={(event) => { touchX.current = event.touches[0]?.clientX ?? null }}
            onTouchEnd={(event) => {
              const moved = (event.changedTouches[0]?.clientX ?? 0) - (touchX.current ?? 0)
              if (isPhone() && Math.abs(moved) > 45) slideTo(Math.min(videos.length - 1, Math.max(0, index + (moved < 0 ? 1 : -1))))
            }}
          >
            {videos.map((video, i) => <img key={video.id} decoding="async" loading="lazy" src={video.photo} alt="" className={i === 0 ? 'top' : undefined} />)}
            <span className="btn">
              <svg className="pl" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2.5v15l13-7.5z" fill="currentColor" /></svg>
              <span>Play {current.title}</span>
            </span>
          </a>
          {/* YouTube loads only after the visitor presses play. */}
          {playing !== null && (
            <div className="frame">
              <iframe
                key={playing} src={`https://www.youtube-nocookie.com/embed/${videos[playing]!.youtubeId}?autoplay=1&playsinline=1&rel=0`}
                title={`${videos[playing]!.title}, live video`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
              />
              <button type="button" className="x frame-x" aria-label="Close the video" onClick={() => setPlaying(null)}>×</button>
            </div>
          )}
        </div>
        <ul className="reel" ref={reel} onScroll={onReelScroll} onPointerDown={() => { pressed.current = index }}>
          {videos.map((video, i) => (
            <li key={video.id}>
              <a
                href={watch(video)} target="_blank" rel="noopener" className={i === index ? 'on' : undefined}
                onPointerEnter={(event) => { if (event.pointerType === 'mouse') select(i) }}
                onFocus={(event) => { if (!isPhone() || event.currentTarget.matches(':focus-visible')) select(i) }}
                onClick={(event) => {
                  if (!plainClick(event)) return
                  event.preventDefault()
                  if (isPhone() && event.detail > 0 && pressed.current !== i) slideTo(i)
                  else play(i)
                }}
              >
                <b lang="bn">{video.titleBn}</b><span className="d">{video.title}</span><time>{video.duration}</time>
              </a>
            </li>
          ))}
        </ul>
      </div>
      {copy.note && <p className="small">{copy.note}</p>}
    </section>
  )
}
