import { z } from 'zod'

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
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .optional()
    .transform((value) => (value || 'http://localhost:3000').replace(/\/$/, '')),
  /** Shows records marked as samples and lets sample products be ordered. Never enable in production. */
  DEMO_CONTENT: flag,
  CRON_SECRET: optional,
  /** Number of trusted reverse proxies in front of the app (Vercel: 1). Zero ignores X-Forwarded-For. */
  TRUSTED_PROXY_COUNT: z.coerce.number().int().min(0).default(0),
  RESEND_API_KEY: optional,
  EMAIL_FROM_ADDRESS: optional,
  EMAIL_FROM_NAME: optional,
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
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  const problems = parsed.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
  throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`)
}

export const env = parsed.data

export const isLocalSite = /^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(env.NEXT_PUBLIC_SITE_URL)
if (env.NODE_ENV === 'production' && env.DEMO_CONTENT && !isLocalSite) {
  throw new Error('DEMO_CONTENT shows sample concerts and lets sample products be ordered. Set it to false for a public website.')
}

export const r2Configured = Boolean(
  env.R2_ENDPOINT && env.R2_BUCKET && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY,
)
export const emailConfigured = Boolean(env.RESEND_API_KEY && env.EMAIL_FROM_ADDRESS)
export const onlinePaymentsEnabled = Boolean(
  env.SSLCOMMERZ_ENABLED && env.SSLCOMMERZ_STORE_ID && env.SSLCOMMERZ_STORE_PASSWORD,
)
