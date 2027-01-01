'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { PlayPauseIcon } from '@/components/shared/Icons'
import { gsap, withGsap } from '@/lib/client/gsap'
import { useReducedMotion } from '@/lib/client/motion'

import { usePlayer } from './PlayerProvider'

/** Quiet parts of the page where the large player fits without covering content. */
const ROOMS = '.hero, .lu-room, .st-road, .end-mark'

/** True while the large player has room, or right after the visitor asks for it. */
function useDocking(open: boolean) {
  const path = usePathname()
  const [inRoom, setInRoom] = useState(false)
  const [asked, setAsked] = useState<number | null>(null)
  const [typing, setTyping] = useState(false)

  useEffect(() => {
    const phone = matchMedia('(max-width:760px)')
    const visible = new Set<Element>()
    let observer: IntersectionObserver | undefined
    let timer: number | undefined
    const observe = () => {
      observer?.disconnect()
      visible.clear()
      setInRoom(false)
      const line = Math.round(innerHeight - (phone.matches ? 44 : 55))
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => (entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target)))
          setInRoom(visible.size > 0)
        },
        { root: document, rootMargin: `-${line}px 0px -${innerHeight - line - 2}px 0px` },
      )
      document.querySelectorAll(ROOMS).forEach((room) => observer!.observe(room))
    }
    const onResize = () => { clearTimeout(timer); timer = window.setTimeout(observe, 200) }
    const isField = (target: EventTarget | null) => target instanceof Element && target.matches('input:not([type=radio]),textarea,select')
    const onFocusIn = (event: FocusEvent) => setTyping(phone.matches && isField(event.target))
    const onFocusOut = () => setTyping(false)
    observe()
    addEventListener('resize', onResize)
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    return () => {
      observer?.disconnect()
      clearTimeout(timer)
      removeEventListener('resize', onResize)
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
    }
  }, [path])

  useEffect(() => {
    if (asked === null) return
    const onScroll = () => { if (Math.abs(scrollY - asked) > 260) setAsked(null) }
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [asked])

  return { shown: open && !typing && (inRoom || asked !== null), ask: () => setAsked(scrollY), release: () => setAsked(null) }
}

/** Renders its small dock where it is placed, and the full player at the end of the page. */
export function MusicPlayer() {
  const { player, state } = usePlayer()
  const reduced = useReducedMotion()
  const { shown: roomy, ask, release } = useDocking(state.open)
  const shown = roomy || (state.open && state.usingVideo)
  const vinyl = useRef<HTMLSpanElement>(null)
  const dockVinyl = useRef<HTMLSpanElement>(null)
  const dockButton = useRef<HTMLButtonElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const spin = useRef<gsap.core.Tween | null>(null)
  const ready = Boolean(player)

  useEffect(() => {
    if (!player) return
    player.attachVideo(host.current)
    return withGsap(() => {
      spin.current = gsap.to([vinyl.current, dockVinyl.current], { rotation: 360, duration: 9, ease: 'none', repeat: -1 }).timeScale(0)
      return () => void spin.current?.kill()
    })
  }, [player])
  useEffect(() => withGsap(() => {
    if (spin.current) gsap.to(spin.current, { timeScale: state.playing && !reduced ? 1 : 0, duration: reduced ? 0 : 0.9, overwrite: true })
  }), [state.playing, reduced, ready])
  useEffect(() => {
    if (!shown && panel.current?.contains(document.activeElement)) dockButton.current?.focus({ preventScroll: true })
  }, [shown])

  if (!player) return <span className="dock" />
  const track = player.track!
  const status = state.unavailable ? (state.url ? 'Listen on YouTube' : 'Coming soon') : state.playing ? 'Playing' : state.loading ? 'Loading' : 'Paused'
  const action = state.unavailable && state.url ? `Play ${track.title} on YouTube` : `${state.playing ? 'Pause' : 'Play'} ${track.title}`
  const openPlayer = () => {
    ask()
    player.open()
    requestAnimationFrame(() => toggle.current?.focus({ preventScroll: true }))
  }
  const closePlayer = () => {
    release()
    player.close()
    requestAnimationFrame(() => dockButton.current?.focus({ preventScroll: true }))
  }

  return (
    <>
      <span className="dock">
        <button ref={dockButton} type="button" className={`mp-dock${shown ? '' : ' in'}${state.playing ? ' on' : ''}`} inert={shown} onClick={openPlayer} aria-label={`Open the music player. ${track.title}, ${status.toLowerCase()}`}>
          <span className="mp-vinyl" aria-hidden="true" ref={dockVinyl}><i /></span>
        </button>
      </span>
      {createPortal(<>
      <div className="mp-tv" ref={host} hidden={!state.usingVideo || !state.open} />
      <aside ref={panel} className={`mp ready${state.playing ? ' on' : ''}${state.unavailable ? ' missing' : ''}${shown ? '' : ' shut'}`} aria-label="Music player" inert={!shown}>
        <span className="mp-rec" aria-hidden="true"><span className="mp-vinyl" ref={vinyl}><i /></span></span>
        <div className="mp-body">
          <div className="mp-text">
            <b>{track.title}</b>
            <span className="mp-state">
              <span className="mp-eq" aria-hidden="true"><i /><i /><i /><i /></span>
              <span role="status">{status}</span>
            </span>
          </div>
          <button ref={toggle} type="button" className="mp-toggle" aria-label={action} disabled={state.unavailable && !state.url} onClick={() => player.toggle()}><PlayPauseIcon /></button>
          <button type="button" className="mp-close" aria-label="Pause and put the music player away" onClick={closePlayer}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
          </button>
        </div>
      </aside>
      </>, document.body)}
    </>
  )
}
