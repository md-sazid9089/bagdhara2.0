import { useSyncExternalStore } from 'react'

const subscribe = (listener: () => void) => {
  if (document.readyState === 'complete') return () => {}
  addEventListener('load', listener, { once: true })
  return () => removeEventListener('load', listener)
}

/** False until the first screen has loaded. Used to hold back pictures that nobody can see yet. */
export const useAfterLoad = () => useSyncExternalStore(subscribe, () => document.readyState === 'complete', () => false)
