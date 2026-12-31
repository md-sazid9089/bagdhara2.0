import { z } from 'zod'

import { ANALYTICS_TYPES, EVENT_TYPES, MAX_PER_LINE } from '@/lib/constants'
import { dhakaDay, isBangladeshiMobile, normalizePhone } from '@/lib/rules'

const text = (max: number) => z.string().trim().max(max, 'This is too long.')
const needed = (max: number) => text(max).min(1, 'This is needed.')
const blank = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (typeof value === 'string' && !value.trim() ? undefined : value), schema.optional())
const futureDay = z.iso.date('Choose a date.').refine((value) => value >= dhakaDay(new Date()), 'Choose a date that has not passed.')

export const bookingSchema = z.object({
  fullName: needed(120),
  organization: blank(text(160)),
  phone: needed(40).refine((value) => { const n = normalizePhone(value).length; return n > 7 && n < 16 }, 'Enter the full phone number.'),
  email: blank(z.email('Enter a full email address.').max(200)),
  eventType: blank(z.enum(EVENT_TYPES)),
  proposedDate: blank(futureDay),
  alternativeDate: blank(futureDay),
  city: needed(120),
  venue: blank(text(200)),
  audience: blank(z.coerce.number('Use a number.').int('Use a whole number.').min(1, 'Use a number above zero.').max(1_000_000)),
  budgetRange: blank(text(80)),
  requirements: blank(text(3000)),
  submissionKey: z.uuid(),
  /** Hidden from people. Only automated senders fill it in. */
  website: z.string().optional(),
})

export const orderSchema = z.object({
  submissionKey: z.uuid(),
  paymentMethod: z.enum(['COD', 'SSLCOMMERZ']),
  items: z.array(z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(1).max(MAX_PER_LINE) })).min(1, 'Your bag is empty.').max(30),
  customer: z.object({
    name: needed(120),
    phone: needed(40).refine(isBangladeshiMobile, 'Enter an 11-digit mobile number, such as 01XXXXXXXXX.').transform(normalizePhone),
    email: blank(z.email('Enter a full email address.').max(200)),
    address: needed(500),
    city: needed(120),
    zone: z.enum(['inside', 'outside'], 'Choose a delivery area.'),
    note: blank(text(500)),
  }),
  /** The total the customer saw. A mismatch stops the order instead of charging a different price. */
  expectedTotal: z.number().int().nonnegative(),
}).refine((order) => order.paymentMethod === 'COD' || order.customer.email, { path: ['customer.email'], message: 'Online payment needs an email address.' })
export type OrderInput = z.infer<typeof orderSchema>

export const trackSchema = z.object({
  // Bookings and orders are counted on the server, so a visitor cannot fake them.
  type: z.enum(ANALYTICS_TYPES).exclude(['booking_submit', 'order_placed']),
  path: z.string().startsWith('/').max(200).transform((value) => value.split(/[?#]/)[0]!),
  subject: z.string().max(120).optional(),
  source: z.enum(['file', 'youtube']).optional(),
})

export const subscribeSchema = z.object({
  email: z.email('Enter a full email address.').max(200).transform((value) => value.toLowerCase()),
  consent: z.literal(true, 'Tick the box to agree.'),
  website: z.string().optional(),
})

/** One message per field, keyed by the field path. */
export const fieldErrors = (error: z.ZodError) => {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) errors[issue.path.join('.')] ??= issue.message
  return errors
}
