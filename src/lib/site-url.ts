/**
 * The public address of the site. Previews on Vercel get their address from the platform, so that one setting does not
 * have to follow every branch. Everywhere else, set NEXT_PUBLIC_SITE_URL.
 */
export function siteUrl(vars: Record<string, string | undefined> = process.env): string {
  const host = vars.VERCEL_ENV === 'production' ? vars.VERCEL_PROJECT_PRODUCTION_URL : vars.VERCEL_BRANCH_URL || vars.VERCEL_URL
  return (vars.NEXT_PUBLIC_SITE_URL?.trim() || (host ? `https://${host}` : 'http://localhost:3000')).replace(/\/$/, '')
}

/** A preview answers under the address of its branch and under the address of this one deployment. */
export const ownOrigins = (vars: Record<string, string | undefined> = process.env): string[] => [
  ...new Set([siteUrl(vars), ...[vars.VERCEL_BRANCH_URL, vars.VERCEL_URL].filter(Boolean).map((host) => `https://${host}`)]),
]
