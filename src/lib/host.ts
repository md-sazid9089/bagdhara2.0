/** Hosts that start servers as needed and keep no files. Netlify tells a running site only its SITE_ID, not its name. */
export const onNetlify = Boolean(process.env.NETLIFY || process.env.SITE_ID)
export const serverless = Boolean(process.env.VERCEL) || onNetlify
