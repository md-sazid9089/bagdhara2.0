import { motion } from './motion'

/** Share of a step, on both sides of every stop, in which the scene rests. */
export const REST = 0.14
/** How quickly the scene follows the page. It has caught up after about three times this long, in seconds. */
const FOLLOW = 0.11
const QUIET = 140
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** Page progress with a resting interval around every stop, and a straight line in between. */
export function withRests(raw: number) {
  const from = Math.floor(raw)
  return from + clamp((raw - from - REST) / (1 - 2 * REST), 0, 1)
}

/**
 * Where the page should come to rest. Null means that the scene already rests, so the page stays where it is.
 * A scroll that stops on the way carries on in its own direction, and only as far as the edge of the next rest.
 */
export function restFor(raw: number, last: number, direction: number) {
  if (raw <= 0 || raw >= last) return null
  const from = Math.floor(raw)
  const fraction = raw - from
  if (fraction <= REST || fraction >= 1 - REST) return null
  const forward = direction === 0 ? fraction >= 0.5 : direction > 0
  return forward ? from + 1 - REST * 0.9 : from + REST * 0.9
}

export type Frame = {
  /** The stop-to-stop position to draw: a whole number at rest. */
  at: number
  /** The same without rests, for scenery that should answer to every scroll. */
  drift: number
  /** Seconds since the previous frame. */
  delta: number
}

type Options = {
  /** The tall element that scrolls by while its first child stays pinned. */
  track: HTMLElement
  view: HTMLElement
  last: number
  /** Draws one frame. Returns true while it still has movement of its own. */
  draw: (frame: Frame) => boolean | void
  /** Reads sizes. Runs before a frame, never during one. */
  measure?: () => void
  onNear?: (near: boolean) => void
}

/**
 * One progress value for a pinned scene with stops. The page always scrolls freely: this only reads the position,
 * follows it smoothly, and finishes a movement that was left halfway once the visitor lets go.
 */
export function mountStops({ track, view, last, draw, measure, onNear }: Options) {
  const abort = new AbortController()
  const on = { signal: abort.signal }
  const passive = { signal: abort.signal, passive: true }
  let enabled = true
  let near = false
  let top = 0
  let step = 1
  let raw = 0
  let shown = 0
  let frame = 0
  let before = 0
  let restart = true

  // The visitor's own scrolling, and the glide that finishes it.
  let direction = 0
  let travelled = 0
  let scrolledTo = 0
  let touching = false
  let jumping = false
  let quietTimer = 0
  let jumpTimer = 0
  let glide: { from: number; to: number; start: number; duration: number } | null = null
  const busy = () => document.querySelector('dialog[open]') !== null
  const inside = () => raw > 0 && raw < last
  const read = () => { raw = clamp((scrollY - top) / step, 0, last) }

  const render = (now: number) => {
    frame = 0
    if (!near || !enabled) return void (glide = null)
    const delta = restart ? 0 : Math.min(0.05, (now - before) / 1000)
    before = now
    if (glide) {
      const part = clamp((now - glide.start) / glide.duration, 0, 1)
      scrollTo({ top: glide.from + (glide.to - glide.from) * (1 - (1 - part) ** 2), behavior: 'instant' })
      scrolledTo = scrollY
      if (part === 1) glide = null
    }
    read()
    if (motion.reduced) shown = Math.round(raw)
    else if (restart) shown = raw
    else shown += (raw - shown) * (1 - Math.exp(-delta / FOLLOW))
    const arrived = motion.reduced || Math.abs(raw - shown) < 0.0008
    if (arrived && !motion.reduced) shown = raw
    restart = false
    const moving = draw({ at: withRests(shown), drift: shown, delta })
    if (!arrived || glide || moving) queue()
    else restart = true
  }
  const queue = () => { frame ||= requestAnimationFrame(render) }
  /** Starts the next movement from what is on screen, not from a stale clock. */
  const wake = () => {
    if (!frame && restart) { restart = false; before = performance.now() }
    queue()
  }
  const snap = () => { restart = true; queue() }

  const glideTo = (position: number, duration: number) => {
    glide = { from: scrollY, to: top + position * step, start: performance.now(), duration }
    wake()
  }
  const settle = () => {
    if (!enabled || !near || motion.reduced || glide || touching || jumping || busy()) return
    read()
    const target = restFor(raw, last, direction)
    if (target === null) return
    glideTo(target, 240 + 160 * Math.min(1, Math.abs(target - raw) / 0.7))
  }
  const settleSoon = () => { clearTimeout(quietTimer); quietTimer = window.setTimeout(settle, QUIET) }
  const release = () => { glide = null; jumping = false }

  addEventListener('scroll', () => {
    if (!near) return void (scrolledTo = scrollY)
    wake()
    if (glide) return
    const moved = scrollY - scrolledTo
    scrolledTo = scrollY
    travelled = Math.sign(moved) === Math.sign(travelled) ? travelled + moved : moved
    // A finger trembles a little when it lifts. That is not a change of direction.
    if (Math.abs(travelled) > 5) direction = Math.sign(travelled)
    settleSoon()
  }, passive)
  addEventListener('wheel', () => { release(); if (near) settleSoon() }, passive)
  addEventListener('touchstart', () => { touching = true; release() }, passive)
  for (const type of ['touchend', 'touchcancel'] as const) {
    addEventListener(type, (event) => { touching = event.touches.length > 0; if (near) settleSoon() }, passive)
  }
  addEventListener('pointerdown', () => { glide = null; if (near) settleSoon() }, passive)
  addEventListener('keydown', release, { ...on, capture: true })
  // A jump from the navigation passes through without being caught, even when a slow phone skips frames.
  document.addEventListener('click', (event) => {
    if (!(event.target as Element).closest?.('a[href*="#"]')) return
    glide = null
    jumping = true
    clearTimeout(jumpTimer)
    jumpTimer = window.setTimeout(landed, 2500)
  }, { ...on, capture: true })
  const landed = () => { if (jumping) { jumping = false; settleSoon() } }
  document.addEventListener('scrollend', landed, on)

  /** Sizes are read here only, and kept until something changes them. */
  const refresh = () => {
    measure?.()
    top = track.getBoundingClientRect().top + scrollY
    step = Math.max(1, (track.offsetHeight - view.offsetHeight) / Math.max(1, last))
    read()
    if (!enabled) return
    snap()
    if (near) settleSoon()
  }
  /** As `refresh`, but the visitor stays with the same stop while the page around it changes size. */
  const refit = () => {
    const held = enabled && near && inside() ? raw : null
    glide = null
    refresh()
    if (held === null) return
    scrollTo({ top: top + held * step, behavior: 'instant' })
    scrolledTo = scrollY
    read()
  }

  let width = innerWidth
  addEventListener('resize', () => {
    // Phone toolbars change only the height, and no size here depends on that.
    if (width === innerWidth) return
    width = innerWidth
    refit()
  }, on)
  // Fonts, filters and sections above move this one. The page height tells.
  let height = 0
  const page = new ResizeObserver(([entry]) => {
    const next = Math.round(entry!.contentRect.height)
    if (next === height) return
    height = next
    refit()
  })
  page.observe(document.body)
  const nearby = new IntersectionObserver(([entry]) => {
    near = Boolean(entry?.isIntersecting)
    onNear?.(near)
    scrolledTo = scrollY
    if (near) refresh()
  }, { root: document, rootMargin: '20% 0px' })
  nearby.observe(track)
  const stopMotion = motion.subscribe(() => { glide = null; refresh() })

  return {
    refresh,
    refit,
    /** Goes to a stop, for the keyboard. */
    go(index: number) {
      if (motion.reduced) scrollTo({ top: top + index * step, behavior: 'instant' })
      else glideTo(index, 420)
    },
    /** The stop that the scene is at, or is on its way to. */
    get goal() { return Math.round(glide ? (glide.to - top) / step : raw) },
    /** True while the scene fills the screen. */
    get pinned() { return near && scrollY >= top - 1 && scrollY <= top + last * step + 1 },
    enable(value: boolean) { enabled = value; glide = null },
    destroy() {
      abort.abort()
      cancelAnimationFrame(frame)
      clearTimeout(quietTimer)
      clearTimeout(jumpTimer)
      page.disconnect()
      nearby.disconnect()
      stopMotion()
    },
  }
}
