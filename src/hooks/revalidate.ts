import { revalidateTag } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload'

export const SITE_TAG = 'site-content'

// Next expires a tag only during a live request, and stays silent when a timer such as scheduled publishing asks.
// So every change also moves this version on. It is part of the cache key, and the whole server process shares it.
const shared = globalThis as { siteContentVersion?: number }
export const contentVersion = () => shared.siteContentVersion ?? 0

/** Expires cached public content now, so the next visitor sees the change. */
export function expireSiteContent() {
  shared.siteContentVersion = Date.now()
  try {
    revalidateTag(SITE_TAG, { expire: 0 })
  } catch {
    // Outside a Next.js request (seed, scripts, tests) there is no tag to expire.
  }
}

export const revalidateAfterChange: CollectionAfterChangeHook = ({ doc }) => {
  expireSiteContent()
  return doc
}
export const revalidateAfterDelete: CollectionAfterDeleteHook = ({ doc }) => {
  expireSiteContent()
  return doc
}
export const revalidateGlobal: GlobalAfterChangeHook = ({ doc }) => {
  expireSiteContent()
  return doc
}
