import { describe, expect, it } from 'vitest'

import { slugify } from '@/collections/shared'
import { canMoveOrder, dhakaDay, isBangladeshiMobile, isPastConcert, normalizePhone, taka } from '@/lib/rules'
import { bookingSchema, fieldErrors, orderSchema, trackSchema } from '@/services/schemas'
import { validationMatches } from '@/services/sslcommerz'

describe('phone numbers', () => {
  it.each([['+880 1712-345678', '01712345678'], ['০১৭১২৩৪৫৬৭৮', '01712345678'], ['008801712345678', '01712345678']])('reads %s', (input, output) => {
    expect(normalizePhone(input)).toBe(output)
    expect(isBangladeshiMobile(input)).toBe(true)
  })
  it.each(['01212345678', '0171234567', 'abc', ''])('refuses %s', (input) => expect(isBangladeshiMobile(input)).toBe(false))
})

describe('concert dates follow the calendar in Dhaka', () => {
  const show = '2027-01-22T13:00:00.000Z'
  it('stays upcoming until the day is over', () => {
    expect(isPastConcert(show, 'SCHEDULED', new Date('2027-01-22T17:59:00Z'))).toBe(false)
    expect(isPastConcert(show, 'SCHEDULED', new Date('2027-01-22T18:01:00Z'))).toBe(true)
  })
  it('archives a completed concert at once', () => expect(isPastConcert(show, 'COMPLETED', new Date('2027-01-01'))).toBe(true))
  it('uses the local day', () => expect(dhakaDay('2027-01-21T20:00:00Z')).toBe('2027-01-22'))
})

it('moves orders forward only', () => {
  expect(canMoveOrder('PENDING', 'CONFIRMED')).toBe(true)
  expect(canMoveOrder('CANCELLED', 'PENDING')).toBe(false)
  expect(canMoveOrder('PENDING', 'DELIVERED')).toBe(false)
  expect(canMoveOrder('DELIVERED', 'RETURNED')).toBe(true)
})
it('writes prices and slugs', () => {
  expect(taka(1250)).toBe('৳ 1,250')
  expect(slugify('No Problem T-shirt!')).toBe('no-problem-t-shirt')
  expect(slugify('পঁচিশ বছর')).toContain('-')
})

describe('forms', () => {
  const booking = { fullName: 'A', phone: '01712345678', city: 'Dhaka', submissionKey: crypto.randomUUID() }
  it('needs only name, phone and city', () => expect(bookingSchema.safeParse({ ...booking, email: '', proposedDate: '' }).success).toBe(true))
  it('explains each problem', () => {
    const result = bookingSchema.safeParse({ ...booking, fullName: ' ', proposedDate: '2020-01-01', email: 'x' })
    expect(Object.keys(fieldErrors(result.error!)).sort()).toEqual(['email', 'fullName', 'proposedDate'])
  })
  it('never accepts a price or a negative quantity from the browser', () => {
    const order = { submissionKey: crypto.randomUUID(), paymentMethod: 'COD', expectedTotal: 1, customer: { name: 'A', phone: '01712345678', address: 'x', city: 'y', zone: 'inside' } }
    expect(orderSchema.safeParse({ ...order, items: [{ variantId: 1, quantity: -1 }] }).success).toBe(false)
    expect(orderSchema.parse({ ...order, items: [{ variantId: 1, quantity: 1, price: 0 }] }).items[0]).not.toHaveProperty('price')
  })
  it('does not let a visitor report orders or bookings', () => {
    expect(trackSchema.safeParse({ type: 'order_placed', path: '/' }).success).toBe(false)
    expect(trackSchema.parse({ type: 'page_view', path: '/x?secret=1' }).path).toBe('/x')
  })
})

describe('SSLCommerz validation', () => {
  const good = { status: 'VALID', tran_id: 'T1', currency_type: 'BDT', currency_amount: '550.00', risk_level: '0' }
  it('accepts an exact match', () => expect(validationMatches(good, 'T1', 550)).toBe(true))
  it.each([{ status: 'FAILED' }, { tran_id: 'T2' }, { currency_amount: '1.00' }, { currency_type: 'USD' }, { risk_level: '1' }])('refuses %o', (change) =>
    expect(validationMatches({ ...good, ...change }, 'T1', 550)).toBe(false))
})
