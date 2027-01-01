import type { gsap as Gsap } from 'gsap'
import type { Draggable as DraggableClass } from 'gsap/Draggable'
import type { Flip as FlipClass } from 'gsap/Flip'
import type { ScrollTrigger as ScrollTriggerClass } from 'gsap/ScrollTrigger'

/**
 * The animation library loads after the first screen is painted, so that it never competes with it.
 * Until then these are undefined: use them inside `withGsap`, or after asking `gsapReady`.
 */
export let gsap: typeof Gsap
export let ScrollTrigger: typeof ScrollTriggerClass
export let Flip: typeof FlipClass
export let Draggable: typeof DraggableClass

/** The script in the page head lays out the sections one by one after the first paint. Scroll positions are right only after that. */
const laidOut = () =>
  new Promise<void>((resolve) => {
    if (!document.documentElement.dataset.hold) resolve()
    else addEventListener('laidout', () => resolve(), { once: true })
  })

let ready = false
let loading: Promise<void> | undefined

const load = () =>
  (loading ??= Promise.all([import('./gsap-bundle'), laidOut()]).then(([bundle]) => {
    // Written out one by one, because the bundler does not see a destructuring assignment to exports.
    gsap = bundle.gsap
    ScrollTrigger = bundle.ScrollTrigger
    Flip = bundle.Flip
    Draggable = bundle.Draggable
    ready = true
    startNext()
  }))

export const gsapReady = () => ready

/** Each start-up runs in a task of its own, so that a slow phone can answer a tap in between. The order never changes. */
const waiting: (() => void)[] = []
function startNext() {
  const start = waiting[0]
  if (!start) return
  setTimeout(() => {
    try { start() } finally {
      waiting.shift()
      startNext()
    }
  })
}

/** Runs the work as soon as the library is there, in the order in which it was asked for. Returns the clean-up for an effect. */
export function withGsap(run: () => void | (() => void)): () => void {
  if (ready && !waiting.length) return run() || (() => {})
  let stopped = false
  let stop: void | (() => void)
  waiting.push(() => { if (!stopped) stop = run() })
  if (!ready) {
    load().catch(() => {
      // Without the library the page stays complete and readable, only still. The next component tries again.
      loading = undefined
      document.documentElement.classList.remove('arrive')
    })
  }
  return () => {
    stopped = true
    stop?.()
  }
}
