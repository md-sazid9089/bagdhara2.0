import { APIError, type CollectionBeforeChangeHook, type CollectionConfig } from 'payload'

import { allow, allowField, hiddenUnless } from '@/access'
import { keepWhileUsed } from '@/hooks/references'
import { convertBooking } from '@/services/convert-booking'
import { BOOKING_STATUSES, CONCERT_STATUSES, EVENT_TYPES } from '@/lib/constants'

import { bilingual, contentCollection, httpsUrl, orderField, slugField } from './shared'

const labels = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value.replaceAll('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase()) }))

const refuse = (message: string) => new APIError(message, 400, undefined, true)

/** A public concert needs a public venue. Otherwise the website would leave the concert out without a word. */
const needsPublishedVenue: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const concert = { ...originalDoc, ...data }
  if (concert._status !== 'published' || !concert.isPublic || !concert.venue) return data
  const id = typeof concert.venue === 'object' ? concert.venue.id : concert.venue
  const venue = await req.payload.findByID({ collection: 'venues', id, depth: 0, disableErrors: true, req })
  if (venue?._status !== 'published') {
    throw refuse(`The venue "${venue?.name ?? id}" is still a draft. Check its name and city, publish it, and then publish this concert.`)
  }
  return data
}
const keepsPublicConcerts: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  if (originalDoc?._status !== 'published' || data._status !== 'draft') return data
  const { docs } = await req.payload.find({
    collection: 'concerts', depth: 0, limit: 1, req,
    where: { and: [{ venue: { equals: originalDoc.id } }, { _status: { equals: 'published' } }, { isPublic: { equals: true } }] },
  })
  if (docs[0]) throw refuse(`The public concert "${docs[0].title}" takes place here. Unpublish the concert first.`)
  return data
}

export const Venues = contentCollection({
  slug: 'venues',
  beforeChange: [keepsPublicConcerts],
  beforeDelete: [keepWhileUsed([{ collection: 'concerts', fields: ['venue'], label: 'concert', title: 'title' }])],
  area: 'events',
  group: 'Events',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'city'] },
  fields: [
    { name: 'name', type: 'text', required: true },
    bilingual('city', 'City', { required: true }),
    { name: 'region', type: 'select', required: true, defaultValue: 'bd', options: [{ value: 'bd', label: 'Bangladesh' }, { value: 'abroad', label: 'Abroad' }] },
    { name: 'address', type: 'text' },
    { name: 'mapUrl', label: 'Map link', type: 'text', validate: httpsUrl },
    slugField('name'),
  ],
})

const concerts = contentCollection({
  slug: 'concerts',
  beforeChange: [needsPublishedVenue],
  area: 'events',
  group: 'Events',
  sample: true,
  defaultSort: 'date',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'date', 'eventStatus', 'isPublic', '_status'] },
  fields: [
    { name: 'title', type: 'text', required: true, admin: { description: 'For staff. The website shows the city and the venue.' } },
    { type: 'row', fields: [
      { name: 'date', type: 'date', required: true, index: true, admin: { date: { pickerAppearance: 'dayAndTime' } } },
      { name: 'venue', type: 'relationship', relationTo: 'venues', required: true },
    ] },
    { type: 'row', fields: [
      { name: 'eventStatus', label: 'Status', type: 'select', required: true, defaultValue: 'SCHEDULED', options: labels(CONCERT_STATUSES) },
      { name: 'ticketUrl', label: 'Ticket link', type: 'text', validate: httpsUrl },
    ] },
    { name: 'isPublic', label: 'Approved for the public website', type: 'checkbox', defaultValue: false, index: true, admin: { position: 'sidebar', description: 'A concert appears on the website only when it is published and approved here.' } },
    { name: 'booking', type: 'relationship', relationTo: 'booking-requests', access: { read: allowField('events'), create: allowField('events'), update: allowField('events') }, admin: { position: 'sidebar', readOnly: true } },
    { name: 'staffNotes', type: 'textarea', access: { read: allowField('events') } },
    slugField(),
    orderField,
  ],
})
const publicConcerts = concerts.access!.read!
export const Concerts: CollectionConfig = {
  ...concerts,
  access: {
    ...concerts.access,
    read: async (args) => {
      const base = await publicConcerts(args)
      return typeof base === 'boolean' ? base : { and: [base, { isPublic: { equals: true } }] }
    },
  },
}

export const OrganizerContacts: CollectionConfig = {
  slug: 'organizer-contacts',
  admin: { group: 'Events', useAsTitle: 'name', defaultColumns: ['name', 'organization', 'phone'], hidden: hiddenUnless('events') },
  access: { read: allow('events'), create: allow('events'), update: allow('events'), delete: allow('events') },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'organization', type: 'text' },
    { type: 'row', fields: [{ name: 'phone', type: 'text', index: true }, { name: 'email', type: 'email' }] },
    { name: 'notes', type: 'textarea' },
    { name: 'bookings', type: 'join', collection: 'booking-requests', on: 'organizer' },
  ],
}

export const BookingRequests: CollectionConfig = {
  slug: 'booking-requests',
  labels: { singular: 'Booking request', plural: 'Booking inbox' },
  defaultSort: '-createdAt',
  admin: { group: 'Events', useAsTitle: 'reference', defaultColumns: ['reference', 'fullName', 'city', 'proposedDate', 'status', 'followUpDate'], hidden: hiddenUnless('events') },
  access: { read: allow('events'), create: allow('events'), update: allow('events'), delete: allow('owner') },
  endpoints: [{ path: '/:id/convert', method: 'post', handler: convertBooking }],
  hooks: {
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create' && !data.reference) {
          data.reference = `BK-${Date.now().toString(36).slice(-6)}${Math.random().toString(36).slice(2, 5)}`.toUpperCase()
        }
        for (const note of data.internalNotes ?? []) {
          if (note.author || !req.user) continue
          note.author = req.user.id
          note.writtenAt = new Date().toISOString()
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'conflicts', type: 'ui', admin: { components: { Field: '/components/admin/BookingPanel#BookingPanel' } } },
    { type: 'row', fields: [
      { name: 'status', type: 'select', required: true, defaultValue: 'NEW', index: true, options: labels(BOOKING_STATUSES) },
      { name: 'followUpDate', type: 'date', index: true },
      { name: 'assignedTo', type: 'relationship', relationTo: 'users' },
    ] },
    { type: 'row', fields: [{ name: 'fullName', type: 'text', required: true }, { name: 'organization', type: 'text' }] },
    { type: 'row', fields: [{ name: 'phone', type: 'text', required: true }, { name: 'email', type: 'email' }] },
    { type: 'row', fields: [
      { name: 'eventType', type: 'select', options: labels(EVENT_TYPES) },
      { name: 'proposedDate', type: 'date', index: true },
      { name: 'alternativeDate', type: 'date' },
    ] },
    { type: 'row', fields: [{ name: 'city', type: 'text', required: true }, { name: 'venue', type: 'text' }] },
    { type: 'row', fields: [{ name: 'audience', label: 'Estimated audience', type: 'number', min: 0 }, { name: 'budgetRange', type: 'text' }] },
    { name: 'requirements', label: 'Additional requirements', type: 'textarea' },
    {
      name: 'internalNotes',
      label: 'Private notes',
      type: 'array',
      fields: [
        { name: 'note', type: 'textarea', required: true },
        { type: 'row', fields: [
          { name: 'author', type: 'relationship', relationTo: 'users', admin: { readOnly: true } },
          { name: 'writtenAt', type: 'date', admin: { readOnly: true } },
        ] },
      ],
    },
    { name: 'reference', type: 'text', unique: true, index: true, admin: { position: 'sidebar', readOnly: true } },
    { name: 'organizer', type: 'relationship', relationTo: 'organizer-contacts', admin: { position: 'sidebar' } },
    { name: 'concert', type: 'relationship', relationTo: 'concerts', admin: { position: 'sidebar', readOnly: true } },
    { name: 'notificationStatus', type: 'select', defaultValue: 'NOT_SENT', options: labels(['NOT_SENT', 'NOT_CONFIGURED', 'SENT', 'FAILED']), admin: { position: 'sidebar', readOnly: true, description: 'Email notice to the band.' } },
    { name: 'submissionKey', type: 'text', unique: true, admin: { hidden: true } },
  ],
}
