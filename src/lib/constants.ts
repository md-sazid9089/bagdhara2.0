export const BOOKING_STATUSES = ['NEW', 'UNDER_REVIEW', 'TENTATIVE', 'NEGOTIATING', 'CONFIRMED', 'DECLINED', 'CANCELLED', 'COMPLETED'] as const
export const CONCERT_STATUSES = ['SCHEDULED', 'SOLD_OUT', 'POSTPONED', 'CANCELLED', 'COMPLETED'] as const
export const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'] as const
export const PAYMENT_STATUSES = ['UNPAID', 'PENDING', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED', 'REFUNDED'] as const
/** HELD: until the payment arrives or the time is over. TAKEN: belongs to the order. EXPIRED and RETURNED: back in stock. */
export const RESERVATION_STATUSES = ['HELD', 'TAKEN', 'EXPIRED', 'RETURNED'] as const
/** Why staff have to look at a payment. */
export const RECONCILIATION_STATUSES = ['NONE', 'PAID_NO_STOCK', 'PAID_AFTER_CANCEL', 'PAID_TWICE', 'RESOLVED'] as const
export const ORDER_EMAILS = ['RECEIVED', 'CONFIRMED', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const
export type OrderEmail = (typeof ORDER_EMAILS)[number]
export const EVENT_TYPES = ['UNIVERSITY', 'CONCERT', 'FESTIVAL', 'CORPORATE', 'PRIVATE', 'OTHER'] as const
export const ANALYTICS_TYPES = ['page_view', 'play_start', 'track_listen', 'ticket_click', 'booking_submit', 'product_view', 'add_to_bag', 'order_placed'] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]
export type AnalyticsType = (typeof ANALYTICS_TYPES)[number]
export const MAX_PER_LINE = 10
export const MAX_PAYMENT_ATTEMPTS = 10
export const MIN_PASSWORD = 12
export const AUDIT_EVENTS = [
  'MFA_ENABLED', 'MFA_REPLACED', 'MFA_DISABLED', 'MFA_RESET', 'MFA_LOCKED', 'RECOVERY_CODE_USED', 'RECOVERY_CODES_RENEWED',
  'ACCOUNT_CREATED', 'ACCOUNT_DELETED', 'ROLE_CHANGED', 'PASSWORD_CHANGED', 'EMAIL_CHANGED',
] as const
export type AuditEvent = (typeof AUDIT_EVENTS)[number]
