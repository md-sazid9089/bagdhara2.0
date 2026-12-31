import type { MetadataRoute } from 'next'

import { env } from '@/lib/env'
import { getSite } from '@/services/content'

export const dynamic = 'force-dynamic'

/** Empty until "Let search engines list the site" is on. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { settings, demo } = await getSite()
  if (!settings.allowIndexing || demo) return []
  return ['/', '/press-kit', '/join'].map((path) => ({ url: new URL(path, env.NEXT_PUBLIC_SITE_URL).href }))
}
