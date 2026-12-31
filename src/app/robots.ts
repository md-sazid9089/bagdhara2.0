import type { MetadataRoute } from 'next'

import { env } from '@/lib/env'

export const dynamic = 'force-dynamic'

/** Staff pages, forms and order links stay out of search. The pages themselves say noindex until the site may be listed. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: ['/', '/api/media/file/'], disallow: ['/admin', '/api/', '/checkout', '/order/'] },
    sitemap: `${env.NEXT_PUBLIC_SITE_URL}/sitemap.xml`,
  }
}
