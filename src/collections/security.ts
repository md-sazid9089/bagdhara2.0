import type { CollectionConfig } from 'payload'

import { allow, hiddenUnless, nobody } from '@/access'
import { AUDIT_EVENTS } from '@/lib/constants'

const serverOnly = { read: nobody, create: nobody, update: nobody, delete: nobody }

/** One authenticator for each staff account. Only src/services/mfa.ts reads or writes it. */
export const MfaCredentials: CollectionConfig = {
  slug: 'mfa-credentials',
  admin: { hidden: true },
  access: serverOnly,
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', unique: true, index: true },
    { name: 'secret', type: 'text' },
    /** A new authenticator waits here until its first code is right. The old one works until then. */
    { name: 'pendingSecret', type: 'text' },
    { name: 'enabledAt', type: 'date' },
    { name: 'recoveryCodes', type: 'json' },
    /** The 30-second step of the last accepted code, so that a code works only once. */
    { name: 'lastStep', type: 'number' },
    { name: 'failures', type: 'number', defaultValue: 0 },
    { name: 'lockedUntil', type: 'date' },
  ],
}

/** Sign-in sessions that passed the second step. */
export const MfaSessions: CollectionConfig = {
  slug: 'mfa-sessions',
  admin: { hidden: true },
  access: serverOnly,
  fields: [
    { name: 'sid', type: 'text', required: true, unique: true, index: true },
    { name: 'user', type: 'relationship', relationTo: 'users', index: true },
    { name: 'confirmedAt', type: 'date', required: true },
  ],
}

export const AuditLog: CollectionConfig = {
  slug: 'audit-log',
  labels: { singular: 'Security event', plural: 'Security log' },
  defaultSort: '-createdAt',
  admin: { group: 'Administration', useAsTitle: 'event', defaultColumns: ['createdAt', 'event', 'account', 'actor'], hidden: hiddenUnless('owner'), description: 'Changes to staff accounts and two-step sign-in. Nobody can edit it.' },
  access: { ...serverOnly, read: allow('owner') },
  fields: [
    { name: 'event', type: 'select', required: true, index: true, options: AUDIT_EVENTS.map((value) => ({ value, label: value.replaceAll('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase()) })) },
    { name: 'account', type: 'text', admin: { description: 'The staff account it is about.' } },
    { name: 'actor', type: 'text', admin: { description: 'Who did it.' } },
    { name: 'detail', type: 'text' },
  ],
}
