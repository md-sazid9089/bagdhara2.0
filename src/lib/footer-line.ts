import type { SiteContent } from '@/types/content'

export const footerLine = (site: SiteContent) =>
  site.demo ? 'Development preview with sample data' : site.copy.footer.line || `© ${new Date().getFullYear()} Bagdhara`
