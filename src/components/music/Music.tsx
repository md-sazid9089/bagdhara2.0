'use client'

import { useEffect, useRef, type CSSProperties } from 'react'

import { usePlayer } from '@/components/layout/PlayerProvider'
import { Heading } from '@/components/shared/Heading'
import { PlayPauseIcon } from '@/components/shared/Icons'
import { gsap, withGsap } from '@/lib/client/gsap'
import { canAnimate, useReducedMotion } from '@/lib/client/motion'
import type { Album, Track } from '@/types/content'

export function Music({ album, tracks }: { album: Album; tracks: Track[] }) {
  const { player, state } = usePlayer()
  const reduced = useReducedMotion()
  const disc = useRef<HTMLSpanElement>(null)
  const title = useRef<HTMLParagraphElement>(null)
  const spin = useRef<gsap.core.Tween | null>(null)
  const shownIndex = useRef(state.index)
  const current = tracks[state.index]

  useEffect(() => { if (tracks.length) player?.sync(tracks) }, [player, tracks])
  useEffect(() => withGsap(() => {
    spin.current = gsap.to(disc.current, { rotation: 360, duration: 14, ease: 'none', repeat: -1 }).timeScale(0)
    return () => void spin.current?.kill()
  }), [])
  // The disc turns only while sound is really playing.
  useEffect(() => withGsap(() => {
    if (spin.current) gsap.to(spin.current, { timeScale: state.playing && !reduced ? 1 : 0, duration: reduced ? 0 : 0.9, overwrite: true })
  }), [state.playing, reduced])
  useEffect(() => {
    if (shownIndex.current === state.index) return
    shownIndex.current = state.index
    if (canAnimate()) gsap.fromTo(title.current, { clipPath: 'inset(-30% 100% -30% 0%)' }, { clipPath: 'inset(-30% 0% -30% 0%)', duration: 0.4, ease: 'power2.out', clearProps: 'clipPath' })
  }, [state.index])

  const art = { '--cover': `url("${album.cover}")`, ...(album.disc && { '--disc': `url("${album.disc}")` }) } as CSSProperties
  return (
    <section className="sec dark music" id="music">
      <Heading en={album.title} bn={album.titleBn} className="even" />
      <div className="grid">
        <div className="record">
          <div className="set" style={art}>
            <div className="cd"><span ref={disc} className="art disc" role="img" aria-label={album.discAlt || `${album.title}, the disc`} /></div>
            <div className="sleeve"><span className="art cover" role="img" aria-label={album.coverAlt || `${album.title}, the cover`} /></div>
          </div>
          {current && (
            <div className="now">
              <p className="t" lang="bn" id="now-t" ref={title}>{current.titleBn || current.title}</p>
              <button type="button" className={`btn${state.playing ? ' on' : ''}`} id="now-a" onClick={() => player?.toggle()}>
                <PlayPauseIcon /><span>{state.playing ? 'Pause' : 'Play'} {current.title}</span>
              </button>
              <p className="now-msg" id="now-msg" role="status">
                {state.unavailable && state.touched && (
                  <>This song isn’t on the site yet. {state.url && <a href={state.url} target="_blank" rel="noopener">Listen on YouTube</a>}</>
                )}
              </p>
            </div>
          )}
        </div>
        <div className="tracks">
          {album.note && <p className="note">{album.note}</p>}
          <ol>
            {tracks.map((track, i) => {
              const active = i === state.index
              const playing = active && state.playing
              return (
                <li key={track.id}>
                  <button type="button" className={`trk${playing ? ' on' : ''}${active && state.loading ? ' load' : ''}`} aria-label={`${playing ? 'Pause' : 'Play'} ${track.title}`} aria-current={(active && (state.touched || state.playing)) || undefined} onClick={() => player?.toggle(i)}>
                    <PlayPauseIcon /><span className="d">{track.title}</span><time>{track.duration}</time>
                  </button>
                </li>
              )
            })}
          </ol>
          {album.links.length > 0 && (
            <p className="now-msg streams">
              Also on {album.links.map((link, i) => <span key={link.url}>{i > 0 && ', '}<a href={link.url} target="_blank" rel="noopener">{link.label}</a></span>)}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
