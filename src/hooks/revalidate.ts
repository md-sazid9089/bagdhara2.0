import { revalidateTag } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload'

export const SITE_TAG = 'site-content'

/** Expires cached public content now, so the next visitor sees the change. */
export function expireSiteContent() {
  try {
    revalidateTag(SITE_TAG, { expire: 0 })
  } catch {
    // Outside a Next.js request (seed, scripts, tests) there is no cache to expire.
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
