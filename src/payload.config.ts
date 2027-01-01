import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { postgresAdapter } from '@payloadcms/db-postgres'
import { resendAdapter } from '@payloadcms/email-resend'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import { hasArea } from './access'
import { AnalyticsEvents, Subscribers } from './collections/audience'
import { BandMembers, StoryMilestones } from './collections/band'
import { InventoryMovements, OrderEmails, Orders, Payments, Products, ProductVariants } from './collections/commerce'
import { ContentChanges, Gallery, HeroSlides, Media, PressAssets, RateLimits, Users } from './collections/core'
import { BookingRequests, Concerts, OrganizerContacts, Venues } from './collections/events'
import { AuditLog, MfaCredentials, MfaSessions } from './collections/security'
import { Albums, LiveVideos, Tracks } from './collections/music'
import { uniqueSignedNames } from './endpoints/signed-names'
import { schedulingEndpoints } from './endpoints/scheduling'
import { HeroSettings, Navigation, PlayerSettings, PressKit, SectionCopy, ShopSettings, SiteSettings } from './globals'
import { captureAdapter } from './lib/email-capture'
import { emailConfigured, env, isLocalSite, r2Configured } from './lib/env'
import { serverless } from './lib/host'
import { ownOrigins } from './lib/site-url'
import { guardSignIn } from './services/mfa'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  secret: env.PAYLOAD_SECRET,
  serverURL: env.NEXT_PUBLIC_SITE_URL,
  csrf: ownOrigins(),
  graphQL: { disable: true },
  telemetry: false,
  onInit: (payload) => {
    guardSignIn(payload)
    if (env.NODE_ENV === 'production' && !isLocalSite && !env.TRUSTED_PROXY_COUNT) {
      payload.logger.warn('TRUSTED_PROXY_COUNT is 0, so all visitors share one limit for bookings and orders. Set it to the number of proxies in front of the app.')
    }
  },
  editor: lexicalEditor(),
  sharp,
  collections: [
    HeroSlides, BandMembers, StoryMilestones, LiveVideos, Gallery, PressAssets,
    Albums, Tracks,
    BookingRequests, Concerts, Venues, OrganizerContacts,
    Products, ProductVariants, InventoryMovements, Orders, Payments, OrderEmails,
    Subscribers, AnalyticsEvents,
    Users, Media, AuditLog, MfaCredentials, MfaSessions, RateLimits, ContentChanges,
  ],
  globals: [HeroSettings, SectionCopy, PressKit, Navigation, SiteSettings, PlayerSettings, ShopSettings],
  db: postgresAdapter({
    pool: { connectionString: env.DATABASE_URL, max: env.DATABASE_POOL_MAX, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 15_000 },
    migrationDir: path.resolve(dirname, 'migrations'),
    // Every schema change goes through a migration, in development too.
    push: false,
  }),
  email: env.EMAIL_CAPTURE_DIR ? captureAdapter(env.EMAIL_CAPTURE_DIR) : emailConfigured
    ? resendAdapter({
        apiKey: env.RESEND_API_KEY!,
        defaultFromAddress: env.EMAIL_FROM_ADDRESS!,
        defaultFromName: env.EMAIL_FROM_NAME ?? 'Bagdhara',
      })
    : undefined,
  plugins: [
    s3Storage({
      enabled: r2Configured,
      // Keeps the database the same with and without R2, so switching storage needs no schema change.
      alwaysInsertFields: true,
      // Uploads go from the browser to R2, past the request size limit of serverless hosts.
      clientUploads: { access: ({ req }) => Boolean(req.user) },
      collections: { media: true },
      bucket: env.R2_BUCKET ?? 'unconfigured',
      config: {
        endpoint: env.R2_ENDPOINT,
        region: 'auto',
        credentials: { accessKeyId: env.R2_ACCESS_KEY_ID ?? '', secretAccessKey: env.R2_SECRET_ACCESS_KEY ?? '' },
      },
    }),
    uniqueSignedNames,
  ],
  upload: { limits: { fileSize: 40_000_000 } },
  endpoints: schedulingEndpoints,
  jobs: {
    // Finished jobs stay for 30 days, so that editors see what was published on schedule.
    deleteJobOnComplete: false,
    // Publishes scheduled content every minute on a normal server. On Vercel and Netlify, visits start the work (src/services/idle-maintenance.ts).
    autoRun: [{ cron: '* * * * *' }],
    shouldAutoRun: () => !serverless,
    access: {
      run: ({ req }) =>
        hasArea(req.user, 'owner') ||
        Boolean(env.CRON_SECRET && req.headers.get('authorization') === `Bearer ${env.CRON_SECRET}`),
    },
  },
  admin: {
    // The other choice asks Gravatar, which would send it a hash of each email address.
    avatar: 'default',
    user: 'users',
    importMap: { baseDir: dirname },
    meta: { titleSuffix: ' | Bagdhara' },
    components: {
      graphics: { Logo: '/components/admin/Brand#Logo', Icon: '/components/admin/Brand#Icon' },
      beforeLogin: ['/components/admin/SecondStep#SecondStep'],
      beforeDashboard: ['/components/admin/Dashboard#Dashboard'],
      afterNavLinks: ['/components/admin/NavLinks#NavLinks'],
      views: {
        twoStep: { Component: '/components/admin/TwoStepView#TwoStepView', path: '/two-step' },
        calendar: { Component: '/components/admin/CalendarView#CalendarView', path: '/calendar' },
        analytics: { Component: '/components/admin/AnalyticsView#AnalyticsView', path: '/analytics' },
      },
    },
  },
  typescript: { outputFile: path.resolve(dirname, 'types/payload.ts') },
})
