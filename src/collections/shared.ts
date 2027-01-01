import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, CollectionBeforeDeleteHook, CollectionConfig, Field, TextFieldSingleValidation } from 'payload'

import { allow, publishedOr, samplesHidden, hiddenUnless, type Area } from '@/access'
import { revalidateAfterChange, revalidateAfterDelete } from '@/hooks/revalidate'
import { clearFailedSchedules } from '@/services/scheduling'

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')

/** URL-safe identifier, filled from another field when left empty. */
export const slugField = (from = 'title'): Field => ({
  name: 'slug',
  type: 'text',
  unique: true,
  index: true,
  admin: { position: 'sidebar', description: 'Filled in automatically when empty.' },
  hooks: {
    beforeValidate: [
      ({ value, data }) => {
        const source = value || data?.[from]
        return typeof source === 'string' && source ? slugify(source) : value
      },
    ],
  },
})

export const orderField: Field = {
  name: 'order',
  type: 'number',
  defaultValue: 0,
  index: true,
  admin: { position: 'sidebar', description: 'Lower numbers come first.' },
}

export const sampleField: Field = {
  name: 'isSample',
  label: 'Sample record',
  type: 'checkbox',
  defaultValue: false,
  index: true,
  admin: {
    position: 'sidebar',
    description: 'Sample records are for development. The public site never shows them in production.',
  },
}

export const bilingual = (name: string, label: string, options: { required?: boolean; long?: boolean } = {}): Field => {
  const type = options.long ? 'textarea' : 'text'
  const fields = [
    { name, label: `${label} (English)`, type, required: options.required },
    { name: `${name}Bn`, label: `${label} (বাংলা)`, type },
  ] as Field[]
  return { type: 'row', fields }
}

export const focusField = (name = 'focus', defaultValue = '50% 50%'): Field => ({
  name,
  label: 'Focus point',
  type: 'text',
  defaultValue,
  validate: ((value: string | null | undefined) =>
    !value || /^\d{1,3}(\.\d+)?%? \d{1,3}(\.\d+)?%?$/.test(value) || 'Use two percentages, such as 50% 30%.') as TextFieldSingleValidation,
  admin: { description: 'The part of the photo to keep in view: left and top, such as 50% 30%.' },
})

export const httpsUrl: TextFieldSingleValidation = (value) => {
  if (!value) return true
  try {
    return new URL(value).protocol === 'https:' || 'Use a full link that starts with https://'
  } catch {
    return 'Use a full link that starts with https://'
  }
}

export const PLATFORMS = ['YouTube', 'Spotify', 'Apple Music', 'YouTube Music', 'Deezer', 'Amazon Music', 'Other']

export const streamingLinks: Field = {
  name: 'streamingLinks',
  type: 'array',
  labels: { singular: 'Streaming link', plural: 'Streaming links' },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'platform', type: 'select', options: PLATFORMS, required: true },
        { name: 'url', label: 'Link', type: 'text', required: true, validate: httpsUrl },
      ],
    },
  ],
}

const schedulePanel: Field = { name: 'schedule', type: 'ui', admin: { components: { Field: '/components/admin/SchedulePanel#SchedulePanel' }, disableListColumn: true } }

const closeFailedSchedules: CollectionAfterChangeHook = async ({ doc, collection, req }) => {
  if (doc._status === 'published') await clearFailedSchedules(req, collection.slug, doc.id)
  return doc
}

type ContentOptions = Omit<CollectionConfig, 'access' | 'versions' | 'hooks'> & {
  beforeChange?: CollectionBeforeChangeHook[]
  beforeDelete?: CollectionBeforeDeleteHook[]
  area?: Area
  group: string
  sample?: boolean
}

/** A public content type: drafts, revisions, scheduled publishing and cache expiry included. */
export function contentCollection({ area = 'content', group, sample, beforeChange = [], beforeDelete = [], ...config }: ContentOptions): CollectionConfig {
  return {
    ...config,
    fields: [schedulePanel, ...config.fields, ...(sample ? [sampleField] : [])],
    admin: { group, hidden: hiddenUnless(area), ...config.admin },
    access: {
      read: publishedOr(area, sample ? samplesHidden : undefined),
      readVersions: allow(area),
      create: allow(area),
      update: allow(area),
      delete: allow(area),
    },
    versions: { drafts: { schedulePublish: true }, maxPerDoc: 25 },
    hooks: { beforeChange, beforeDelete, afterChange: [revalidateAfterChange, closeFailedSchedules], afterDelete: [revalidateAfterDelete] },
  }
}
