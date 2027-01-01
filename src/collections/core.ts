import { APIError, type CollectionConfig } from 'payload'

import { allow, allowField, hasArea, hiddenUnless, isStaff, nobody, ROLES } from '@/access'
import { mfaEndpoints } from '@/endpoints/mfa'
import { auditAccount, auditDeletion, forgetAccount, guardAccountChange, guardAccountDeletion } from '@/hooks/accounts'
import { keepWhileUsed } from '@/hooks/references'
import { answerMissingFile, giveUniqueName, keepOriginalName } from '@/hooks/media'
import { revalidateAfterChange, revalidateAfterDelete } from '@/hooks/revalidate'
import { MIN_PASSWORD } from '@/lib/constants'
import { r2Configured, uploadsPossible } from '@/lib/env'
import { IMAGE_SIZES, MEDIA_DIR } from '@/lib/media-names'
import { siteUrl } from '@/lib/site-url'

import { bilingual, contentCollection, focusField, httpsUrl, orderField } from './shared'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: { group: 'Administration', useAsTitle: 'name', defaultColumns: ['name', 'email', 'role'], hidden: hiddenUnless('owner') },
  auth: {
    tokenExpiration: 60 * 60 * 8,
    maxLoginAttempts: 6,
    lockTime: 15 * 60 * 1000,
    useSessions: true,
    cookies: { secure: process.env.NODE_ENV === 'production' && !siteUrl().startsWith('http://'), sameSite: 'Lax' },
  },
  access: {
    admin: ({ req }) => Boolean(req.user),
    read: ({ req }) => hasArea(req.user, 'owner') || (req.user ? { id: { equals: req.user.id } } : false),
    create: allow('owner'),
    update: ({ req }) => hasArea(req.user, 'owner') || (req.user ? { id: { equals: req.user.id } } : false),
    delete: allow('owner'),
    unlock: allow('owner'),
  },
  endpoints: [
    {
      // The first owner is created with `pnpm owner:create`, never through a public form.
      path: '/first-register',
      method: 'post',
      handler: () => Response.json({ errors: [{ message: 'Registration is closed.' }] }, { status: 403 }),
    },
    ...mfaEndpoints,
  ],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        // Payload itself accepts three characters.
        const password: unknown = data?.password
        if (typeof password === 'string' && password && password.length < MIN_PASSWORD) {
          throw new APIError(`Use a password with at least ${MIN_PASSWORD} characters.`, 400, undefined, true)
        }
        return data
      },
    ],
    beforeChange: [
      async ({ data, originalDoc, operation, req }) => {
        if (operation !== 'update' || originalDoc?.role !== 'OWNER' || !data.role || data.role === 'OWNER') return data
        const { totalDocs } = await req.payload.count({ collection: 'users', where: { role: { equals: 'OWNER' } }, req })
        if (totalDocs < 2) throw new APIError('The last owner cannot give up the owner role.', 400, undefined, true)
        return data
      },
      guardAccountChange,
    ],
    afterChange: [auditAccount],
    afterDelete: [auditDeletion],
    beforeDelete: [
      guardAccountDeletion,
      async ({ id, req }) => {
        const others = await req.payload.count({
          collection: 'users',
          where: { and: [{ role: { equals: 'OWNER' } }, { id: { not_equals: id } }] },
          req,
        })
        if (!others.totalDocs) throw new APIError('The last owner cannot be deleted.', 400, undefined, true)
      },
      forgetAccount,
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'CONTENT_EDITOR',
      saveToJWT: true,
      options: ROLES.map((value) => ({ value, label: value.replace('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase()) })),
      access: { create: allowField('owner'), update: allowField('owner') },
    },
    { name: 'twoStep', type: 'ui', admin: { components: { Field: '/components/admin/UserTwoStep#UserTwoStep' } } },
  ],
}

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Media file', plural: 'Media library' },
  admin: { group: 'Administration', useAsTitle: 'alt', defaultColumns: ['filename', 'alt', 'isPrivate'], description: uploadsPossible ? undefined : 'New files cannot be added on this copy of the site, because no file storage is connected yet. Descriptions can be changed.' },
  access: {
    read: ({ req }) => (req.user ? true : { isPrivate: { not_equals: true } }),
    create: uploadsPossible ? isStaff : nobody,
    // Shop staff add product photos, but cannot replace or hide the band's files.
    update: allow('content'),
    delete: allow('content'),
  },
  upload: {
    // With R2 the local folder plays no part, so files that were left in it cannot change the name of an upload.
    staticDir: r2Configured ? '.media-in-r2' : MEDIA_DIR,
    handlers: [answerMissingFile],
    // A stored file never changes under its address, because every upload gets a new name.
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'private, max-age=604800, immutable')
      return headers
    },
    // SVG is left out on purpose: it can carry scripts.
    mimeTypes: ['image/webp', 'image/jpeg', 'image/png', 'image/avif', 'audio/mpeg', 'audio/mp4', 'audio/ogg', 'application/pdf'],
    imageSizes: [...IMAGE_SIZES],
    adminThumbnail: 'thumb',
    focalPoint: false,
  },
  hooks: {
    beforeOperation: [giveUniqueName],
    beforeChange: [keepOriginalName],
    beforeDelete: [
      keepWhileUsed([
        { collection: 'hero-slides', fields: ['photo', 'fullPhoto'], label: 'hero window', title: 'caption' },
        { collection: 'band-members', fields: ['photo'], label: 'band member', title: 'name' },
        { collection: 'story-milestones', fields: ['bigPhoto', 'smallPhoto'], label: 'story milestone', title: 'title' },
        { collection: 'live-videos', fields: ['photo'], label: 'live video', title: 'title' },
        { collection: 'gallery', fields: ['photo'], label: 'gallery photo', title: 'caption' },
        { collection: 'press-assets', fields: ['file'], label: 'press item', title: 'title' },
        { collection: 'albums', fields: ['cover', 'disc'], label: 'album', title: 'title' },
        { collection: 'tracks', fields: ['audio'], label: 'song', title: 'title' },
        { collection: 'products', fields: ['photos'], label: 'product', title: 'name' },
      ]),
    ],
    afterChange: [revalidateAfterChange],
    afterDelete: [revalidateAfterDelete],
  },
  fields: [
    { name: 'alt', label: 'Description', type: 'text', required: true, admin: { description: 'What the picture shows, for people who cannot see it.' } },
    { name: 'credit', type: 'text' },
    { name: 'originalFilename', label: 'Name of the uploaded file', type: 'text', access: { create: nobody, update: nobody }, admin: { readOnly: true, position: 'sidebar', description: 'The stored file has a longer name that is used only once.' } },
    { name: 'isPrivate', label: 'Staff only', type: 'checkbox', defaultValue: false, index: true, admin: { position: 'sidebar' } },
  ],
}

export const HeroSlides = contentCollection({
  slug: 'hero-slides',
  labels: { singular: 'Hero window', plural: 'Hero windows' },
  group: 'Website',
  defaultSort: 'order',
  admin: { useAsTitle: 'caption', defaultColumns: ['caption', 'order', '_status'], description: 'Photos in the train windows.' },
  fields: [
    { name: 'caption', type: 'text', required: true },
    { name: 'photo', type: 'upload', relationTo: 'media', required: true },
    { name: 'fullPhoto', label: 'Larger photo', type: 'upload', relationTo: 'media', admin: { description: 'Opens instead of the window photo when set.' } },
    { name: 'wide', label: 'Wide window', type: 'checkbox', defaultValue: false },
    focusField(),
    orderField,
  ],
})

export const Gallery = contentCollection({
  slug: 'gallery',
  labels: { singular: 'Gallery photo', plural: 'Gallery' },
  group: 'Website',
  defaultSort: 'order',
  admin: { useAsTitle: 'caption', description: 'Band photographs for the press kit.' },
  fields: [
    ...[bilingual('caption', 'Caption', { required: true })],
    { name: 'photo', type: 'upload', relationTo: 'media', required: true },
    { name: 'credit', type: 'text' },
    orderField,
  ],
})

export const PressAssets = contentCollection({
  slug: 'press-assets',
  labels: { singular: 'Press item', plural: 'Press items' },
  group: 'Website',
  defaultSort: 'order',
  admin: { useAsTitle: 'title', description: 'Approved logos and media coverage. Never add technical riders or contracts here.' },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'kind', type: 'select', required: true, defaultValue: 'LOGO', options: [{ value: 'LOGO', label: 'Logo download' }, { value: 'COVERAGE', label: 'Media coverage' }] },
    { name: 'file', type: 'upload', relationTo: 'media', admin: { condition: (data) => data?.kind === 'LOGO' } },
    { name: 'publication', type: 'text', admin: { condition: (data) => data?.kind === 'COVERAGE' } },
    { name: 'url', label: 'Link', type: 'text', validate: httpsUrl, admin: { condition: (data) => data?.kind === 'COVERAGE' } },
    { name: 'publishedOn', type: 'date', admin: { condition: (data) => data?.kind === 'COVERAGE' } },
    orderField,
  ],
})

/** One row for each change to public content. Every server compares the newest one before it answers from its cache. */
export const ContentChanges: CollectionConfig = {
  slug: 'content-changes',
  admin: { hidden: true },
  access: { read: nobody, create: nobody, update: nobody, delete: nobody },
  fields: [],
}

export const RateLimits: CollectionConfig = {
  slug: 'rate-limits',
  admin: { hidden: true },
  access: { read: nobody, create: nobody, update: nobody, delete: nobody },
  fields: [
    { name: 'key', type: 'text', unique: true, index: true, required: true },
    { name: 'hits', type: 'number', required: true },
    { name: 'expiresAt', type: 'date', required: true, index: true },
  ],
}
