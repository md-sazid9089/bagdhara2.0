import { z } from 'zod'

import { serverless } from './host'
import { siteUrl } from './site-url'

const flag = z
  .enum(['true', 'false', ''])
  .optional()
  .transform((value) => value === 'true')
const optional = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined)

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required (see .env.example)'),
  PAYLOAD_SECRET: z.string().min(24, 'PAYLOAD_SECRET needs at least 24 characters'),
  /** Connections per server. Serverless hosts run many servers, so each one gets fewer. */
  DATABASE_POOL_MAX: z
    .string()
    .optional()
    .transform((value) => Number(value || (serverless ? 5 : 10)))
    .refine((value) => Number.isInteger(value) && value >= 2 && value <= 100, 'DATABASE_POOL_MAX must be a whole number from 2 to 100'),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .optional()
    .transform(() => siteUrl()),
  /** Shows records marked as samples and lets sample products be ordered. Never enable in production. */
  DEMO_CONTENT: flag,
  /** A copy for the client to look at: search engines stay out, nothing is paid and no email is sent. */
  CLIENT_REVIEW: flag,
  CRON_SECRET: optional,
  /** Encrypts the authenticator secrets of staff. Falls back to a key derived from PAYLOAD_SECRET. */
  MFA_ENCRYPTION_KEY: optional.refine((value) => !value || value.length >= 32, 'MFA_ENCRYPTION_KEY needs at least 32 characters'),
  /** How long an online order holds its stock while the customer pays. */
  PAYMENT_RESERVATION_MINUTES: z
    .string()
    .optional()
    .transform((value) => Number(value || 15))
    .refine((value) => Number.isInteger(value) && value >= 5 && value <= 1440, 'PAYMENT_RESERVATION_MINUTES must be a whole number from 5 to 1440'),
  /** Number of trusted reverse proxies in front of the app (Vercel: 1). Zero ignores X-Forwarded-For. */
  TRUSTED_PROXY_COUNT: z.coerce.number().int().min(0).default(0),
  RESEND_API_KEY: optional,
  EMAIL_FROM_ADDRESS: optional,
  EMAIL_FROM_NAME: optional,
  /** Writes emails to this folder instead of sending them. For local development and tests only. */
  EMAIL_CAPTURE_DIR: optional,
  R2_ENDPOINT: optional,
  R2_BUCKET: optional,
  R2_ACCESS_KEY_ID: optional,
  R2_SECRET_ACCESS_KEY: optional,
  SSLCOMMERZ_ENABLED: flag,
  SSLCOMMERZ_SANDBOX: z
    .enum(['true', 'false', ''])
    .optional()
    .transform((value) => value !== 'false'),
  SSLCOMMERZ_STORE_ID: optional,
  SSLCOMMERZ_STORE_PASSWORD: optional,
  /** Points payments at a stand-in on this machine. Refused for any other address. */
  SSLCOMMERZ_LOCAL_URL: optional.refine((value) => !value || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(value), 'SSLCOMMERZ_LOCAL_URL must be an address on this machine'),
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  const problems = parsed.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
  throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`)
}

export const env = parsed.data

export const isLocalSite = /^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(env.NEXT_PUBLIC_SITE_URL)
if (env.NODE_ENV === 'production' && env.DEMO_CONTENT && !isLocalSite && !env.CLIENT_REVIEW) {
  throw new Error('DEMO_CONTENT shows sample concerts and lets sample products be ordered. Set it to false for a public website, or set CLIENT_REVIEW=true for a review copy.')
}
if (!isLocalSite && (env.EMAIL_CAPTURE_DIR || env.SSLCOMMERZ_LOCAL_URL)) {
  throw new Error('EMAIL_CAPTURE_DIR and SSLCOMMERZ_LOCAL_URL are for local development. Remove them for a public website.')
}

export const r2Configured = Boolean(
  env.R2_ENDPOINT && env.R2_BUCKET && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY,
)
/** Without a bucket, a serverless host loses every uploaded file, so uploads are switched off there. */
export const uploadsPossible = r2Configured || !serverless
export const emailConfigured = !env.CLIENT_REVIEW && Boolean(env.EMAIL_CAPTURE_DIR || (env.RESEND_API_KEY && env.EMAIL_FROM_ADDRESS))
export const onlinePaymentsEnabled = Boolean(
  !env.CLIENT_REVIEW && env.SSLCOMMERZ_ENABLED && env.SSLCOMMERZ_STORE_ID && env.SSLCOMMERZ_STORE_PASSWORD,
)
