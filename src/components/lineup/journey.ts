import { motion } from '@/lib/client/motion'

export type Journey = { refresh: () => void; destroy: () => void }

/** Moves the cast along an arc as the page scrolls, one member per step. The page itself always scrolls freely. */
export function mountJourney(section: HTMLElement, count: number, onActive: (index: number) => void): Journey {
  const abort = new AbortController()
  const on = { signal: abort.signal }
  const passive = { signal: abort.signal, passive: true }
  const find = (id: string) => section.querySelector<HTMLElement>(`#lu-${id}`)!
  const track = find('journey')
  const view = find('view')
  const stage = find('stage')
  const last = Math.max(1, count - 1)
  let step = 1
  let narrow = false
  let active = 0
  let queued = false
  let near = true
  const busy = () => document.querySelector('dialog[open]') !== null

  const progress = () => -track.getBoundingClientRect().top / step
  const render = () => {
    queued = false
    if (busy() || !near) return
    const raw = Math.min(count - 1, Math.max(0, progress()))
    const nearest = Math.round(raw)
    const position = motion.reduced ? nearest : raw
    if (nearest !== active) {
      active = nearest
      onActive(nearest)
    }
    const fraction = position % 1
    const eased = Math.floor(position) + fraction * fraction * (3 - 2 * fraction)
    ;[...stage.children].forEach((child, i) => {
      const { style } = child as HTMLElement
      const offset = i - eased
      const distance = Math.abs(offset)
      const x = Math.sin(Math.min(distance, 1.85) * 0.77) * Math.sign(offset) * (narrow ? 57 : 45)
      const drop = Math.min(1.85, distance) ** 1.65 * 4
      const opacity = Math.max(0, 1 - 0.3 * distance - 0.8 * Math.max(0, distance - 1))
      style.transform = `translateX(calc(-50% + ${x}vw)) translateY(${drop}%) rotate(${offset * 11}deg) scale(${Math.max(0.38, 1 - 0.3 * distance)})`
      style.opacity = String(opacity)
      style.visibility = opacity < 0.08 ? 'hidden' : 'visible'
      style.zIndex = String(10 - Math.round(distance * 4))
    })
  }
  const queue = () => {
    if (queued) return
    queued = true
    requestAnimationFrame(render)
  }
  const measure = () => {
    step = (track.offsetHeight - view.offsetHeight) / last || 1
    narrow = innerWidth <= 700 || innerWidth < innerHeight
    render()
  }

  // After a scroll ends between two members, glide to the closer one.
  let anchor: number | null = null
  let touching = false
  let jumping = false
  let settleTimer = 0
  let jumpTimer = 0
  const inside = () => {
    const box = track.getBoundingClientRect()
    return box.top <= 1 && box.bottom >= innerHeight - 1
  }
  const settle = () => {
    if (!inside()) return void (anchor = null)
    if (jumping || touching || motion.reduced || busy()) return
    const at = progress()
    anchor ??= Math.round(at)
    const moved = at - anchor
    const target = Math.min(count - 1, Math.max(0, Math.abs(moved) < 0.1 ? anchor : moved > 0 ? Math.ceil(at - 0.1) : Math.floor(at + 0.1)))
    anchor = target
    if (Math.abs(at - target) > 0.004) scrollTo({ top: scrollY + (target - at) * step, behavior: 'smooth' })
  }
  const settleSoon = () => { clearTimeout(settleTimer); settleTimer = window.setTimeout(settle, 150) }

  addEventListener('scroll', () => { queue(); settleSoon() }, passive)
  addEventListener('resize', measure, on)
  addEventListener('touchstart', () => { touching = true; jumping = false }, passive)
  for (const type of ['touchend', 'touchcancel']) addEventListener(type, () => { touching = false; settleSoon() }, passive)
  addEventListener('wheel', () => { jumping = false }, passive)
  // A jump from the navigation passes through without being caught.
  document.addEventListener('click', (event) => {
    if (!(event.target as Element).closest?.('a[href^="#"]')) return
    jumping = true
    clearTimeout(jumpTimer)
    jumpTimer = window.setTimeout(() => { jumping = false }, 4000)
  }, { ...on, capture: true })
  addEventListener('keydown', (event) => {
    jumping = false
    if (event.altKey || event.metaKey || event.ctrlKey || busy() || !inside() || (event.target as Element).matches('input,textarea,select')) return
    const direction = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[event.key]
    if (!direction || active + direction < 0 || active + direction > count - 1) return
    event.preventDefault()
    anchor = active + direction
    scrollTo({ top: scrollY + track.getBoundingClientRect().top + anchor * step, behavior: motion.reduced ? 'instant' : 'smooth' })
  }, on)

  const nearby = new IntersectionObserver(([entry]) => {
    near = Boolean(entry?.isIntersecting)
    section.classList.toggle('lu-near', near)
    if (near) queue()
  }, { root: document, rootMargin: '20% 0px' })
  nearby.observe(section)
  // The coach that hides the station pulls away once, on arrival.
  const arrival = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return
    section.classList.add('lu-go')
    arrival.disconnect()
  }, { root: document, threshold: 0.45 })
  arrival.observe(view)

  const setMotion = (reduced: boolean) => { section.classList.toggle('lu-still', reduced); measure() }
  const stopMotion = motion.subscribe(setMotion)
  setMotion(motion.reduced)

  return {
    refresh: measure,
    destroy() {
      abort.abort()
      clearTimeout(settleTimer)
      clearTimeout(jumpTimer)
      nearby.disconnect()
      arrival.disconnect()
      stopMotion()
    },
  }
}
