import type { CollectionConfig } from 'payload'

import { allow, hiddenUnless, nobody } from '@/access'
import { ANALYTICS_TYPES } from '@/lib/constants'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  defaultSort: '-createdAt',
  admin: { group: 'Audience', useAsTitle: 'email', defaultColumns: ['email', 'status', 'createdAt'], hidden: hiddenUnless('audience') },
  access: { read: allow('audience'), create: allow('audience'), update: allow('audience'), delete: allow('audience') },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true, index: true },
    { name: 'status', type: 'select', required: true, defaultValue: 'SUBSCRIBED', options: [{ value: 'SUBSCRIBED', label: 'Subscribed' }, { value: 'UNSUBSCRIBED', label: 'Unsubscribed' }] },
    { name: 'consentAt', type: 'date', admin: { readOnly: true } },
  ],
}

/** Counts only. No visitor ID, address or device data is stored. */
export const AnalyticsEvents: CollectionConfig = {
  slug: 'analytics-events',
  labels: { singular: 'Analytics event', plural: 'Analytics events' },
  defaultSort: '-createdAt',
  admin: { group: 'Audience', defaultColumns: ['createdAt', 'type', 'subject', 'path'], hidden: hiddenUnless('audience') },
  access: { read: allow('audience'), create: nobody, update: nobody, delete: allow('owner') },
  fields: [
    { name: 'type', type: 'select', required: true, index: true, options: [...ANALYTICS_TYPES] },
    { name: 'path', type: 'text' },
    { name: 'subject', type: 'text', index: true },
    { name: 'source', type: 'text' },
  ],
}
