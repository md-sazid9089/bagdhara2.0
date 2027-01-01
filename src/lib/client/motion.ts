import { useSyncExternalStore } from 'react'

import { gsap, gsapReady, ScrollTrigger, withGsap } from './gsap'

/** One switch for the whole page: the system setting, or the "Turn motion off" button. */
type Listener = (reduced: boolean) => void
const listeners = new Set<Listener>()
let reduced = false
let started = false

function apply(value: boolean) {
  reduced = value
  const root = document.documentElement
  root.classList.toggle('calm', value)
  if (value) root.classList.remove('arrive')
  listeners.forEach((listener) => listener(value))
  if (gsapReady()) ScrollTrigger.refresh()
}

function start() {
  if (started || typeof window === 'undefined') return
  started = true
  const query = matchMedia('(prefers-reduced-motion: reduce)')
  reduced = query.matches
  document.documentElement.classList.toggle('calm', reduced)
  query.addEventListener('change', (event) => apply(event.matches))
}

export const motion = {
  get reduced() {
    start()
    return reduced
  },
  set: apply,
  subscribe(listener: Listener) {
    start()
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
}

export const useReducedMotion = () => useSyncExternalStore(motion.subscribe, () => motion.reduced, () => false)

/** Whether a click or tap may animate now. Before the library has loaded, things appear at once. */
export const canAnimate = () => !motion.reduced && gsapReady()

/**
 * Builds scroll animations for phone or wide screens, and takes them down again when the
 * layout changes, when motion is switched off, or when the component leaves the page.
 */
export function motionScope(build: (conditions: { phone: boolean; first: boolean }) => void) {
  let media: gsap.MatchMedia | undefined
  let first = true
  const create = () => {
    media = gsap.matchMedia()
    media.add({ phone: '(max-width:760px)', wide: '(min-width:761px)' }, (context) => {
      const wasFirst = first
      first = false
      build({ phone: Boolean(context.conditions?.phone), first: wasFirst })
    })
  }
  let cancel: (() => void) | undefined
  const mount = () => { cancel = withGsap(create) }
  const unsubscribe = motion.subscribe((isReduced) => {
    cancel?.()
    media?.revert()
    media = undefined
    if (!isReduced) mount()
  })
  if (!motion.reduced) mount()
  return () => {
    unsubscribe()
    cancel?.()
    media?.revert()
  }
}
