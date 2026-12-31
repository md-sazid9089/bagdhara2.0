import type { OrderStatus } from './constants'

/** Bengali digits, +880 and spacing all become an 11-digit local number. */
export const normalizePhone = (value: string) =>
  value
    .replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
    .replace(/\D/g, '')
    .replace(/^(?:00)?880/, '0')
    .replace(/^00/, '0')

export const isBangladeshiMobile = (value: string) => /^01[3-9]\d{8}$/.test(normalizePhone(value))

export const taka = (amount: number) => `৳ ${amount.toLocaleString('en-US')}`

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

/** Calendar date in Dhaka, as YYYY-MM-DD. */
export const dhakaDay = (value: string | Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value))

/** A concert is over once its calendar day in Dhaka has passed, or when staff mark it completed. */
export const isPastConcert = (date: string, status: string, now = new Date()) =>
  status === 'COMPLETED' || dhakaDay(date) < dhakaDay(now)
