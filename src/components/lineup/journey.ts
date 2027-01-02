import { motion } from '@/lib/client/motion'
import { mountStops } from '@/lib/client/stops'

export type Journey = { refresh: () => void; destroy: () => void }

/** Moves the cast along an arc as the page scrolls, one member per step. */
export function mountJourney(section: HTMLElement, count: number, onActive: (index: number) => void): Journey {
  const abort = new AbortController()
  const find = (id: string) => section.querySelector<HTMLElement>(`#lu-${id}`)!
  const view = find('view')
  const caption = find('caption')
  const actors = [...find('stage').children] as HTMLElement[]
  let narrow = false
  let active = 0

  const draw = (at: number) => {
    const nearest = Math.round(at)
    if (nearest !== active) {
      active = nearest
      onActive(nearest)
    }
    actors.forEach(({ style }, i) => {
      const offset = i - at
      const distance = Math.abs(offset)
      const opacity = Math.max(0, 1 - 0.3 * distance - 0.8 * Math.max(0, distance - 1))
      if (opacity < 0.08) {
        if (style.visibility !== 'hidden') style.visibility = 'hidden'
        return
      }
      const x = Math.sin(Math.min(distance, 1.85) * 0.77) * Math.sign(offset) * (narrow ? 57 : 45)
      const drop = Math.min(1.85, distance) ** 1.65 * 4
      style.transform = `translateX(calc(-50% + ${x.toFixed(3)}vw)) translateY(${drop.toFixed(3)}%) rotate(${(offset * 11).toFixed(3)}deg) scale(${Math.max(0.38, 1 - 0.3 * distance).toFixed(4)})`
      style.opacity = opacity.toFixed(3)
      style.visibility = 'visible'
      const order = String(10 - Math.round(distance * 4))
      if (style.zIndex !== order) style.zIndex = order
    })
    // The name leaves with one member and arrives with the next. It changes while it cannot be seen.
    const away = at - nearest
    const shown = Math.min(1, Math.max(0, (0.48 - Math.abs(away)) / 0.3))
    caption.style.opacity = shown.toFixed(3)
    caption.style.transform = shown === 1 ? '' : `translateY(${(-Math.sign(away) * (1 - shown) * 12).toFixed(2)}px)`
  }

  const stops = mountStops({
    track: find('journey'), view, last: count - 1,
    measure: () => { narrow = innerWidth <= 700 || innerWidth < innerHeight },
    draw: ({ at }) => draw(at),
    onNear: (near) => section.classList.toggle('lu-near', near),
  })

  addEventListener('keydown', (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey || !stops.pinned || document.querySelector('dialog[open]') || (event.target as Element).matches('input,textarea,select')) return
    const direction = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[event.key]
    const next = stops.goal + (direction ?? 0)
    if (!direction || next < 0 || next > count - 1) return
    event.preventDefault()
    stops.go(next)
  }, { signal: abort.signal })

  // The coach that hides the station pulls away once, on arrival.
  const arrival = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return
    section.classList.add('lu-go')
    arrival.disconnect()
  }, { root: document, threshold: 0.45 })
  arrival.observe(view)

  const setMotion = (reduced: boolean) => section.classList.toggle('lu-still', reduced)
  const stopMotion = motion.subscribe(setMotion)
  setMotion(motion.reduced)
  draw(0)

  return {
    refresh: stops.refresh,
    destroy() {
      abort.abort()
      stops.destroy()
      arrival.disconnect()
      stopMotion()
    },
  }
}
