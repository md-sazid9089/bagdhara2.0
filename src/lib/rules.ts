import type { OrderStatus } from './constants'

/** Bengali digits, +880 and spacing all become an 11-digit local number. */
export const normalizePhone = (value: string) =>
  value
    .replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
    .replace(/\D/g, '')
    .replace(/^(?:00)?880/, '0')
    .replace(/^00/, '0')

export const isBangladeshiMobile = (value: string) => /^01[3-9]\d{8}$/.test(normalizePhone(value))

// Written by hand, because the first use of the browser's own number formatting is slow on phones.
export const taka = (amount: number) => `৳ ${String(amount).replace(/\B(?=(\d{3})+$)/g, ',')}`

const NEXT: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'SHIPPED', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'RETURNED'],
  DELIVERED: ['RETURNED'],
  CANCELLED: [],
  RETURNED: [],
}

export const canMoveOrder = (from: OrderStatus, to: OrderStatus) => from === to || NEXT[from].includes(to)
export const releasesStock = (status: OrderStatus) => status === 'CANCELLED' || status === 'RETURNED'

/**
 * Calendar date in Dhaka, as YYYY-MM-DD. Bangladesh is six hours ahead of UTC all year. The browser's own time zone
 * formatting gives the same answer, but its first use holds up a slow phone for more than 50 milliseconds.
 */
export const dhakaDay = (value: string | Date) => new Date(new Date(value).getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec']
/** The parts of a date as the site writes them: 05, Sept, 2026. */
export function dateParts(value: string | Date) {
  const [year, month, day] = dhakaDay(value).split('-') as [string, string, string]
  return { day, month: MONTHS[Number(month) - 1]!, year }
}

/** A concert is over once its calendar day in Dhaka has passed, or when staff mark it completed. */
export const isPastConcert = (date: string, status: string, now = new Date()) =>
  status === 'COMPLETED' || dhakaDay(date) < dhakaDay(now)
