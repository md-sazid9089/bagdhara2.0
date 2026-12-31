export const BOOKING_STATUSES = ['NEW', 'UNDER_REVIEW', 'TENTATIVE', 'NEGOTIATING', 'CONFIRMED', 'DECLINED', 'CANCELLED', 'COMPLETED'] as const
export const CONCERT_STATUSES = ['SCHEDULED', 'SOLD_OUT', 'POSTPONED', 'CANCELLED', 'COMPLETED'] as const
export const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'] as const
export const PAYMENT_STATUSES = ['UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED'] as const
export const EVENT_TYPES = ['UNIVERSITY', 'CONCERT', 'FESTIVAL', 'CORPORATE', 'PRIVATE', 'OTHER'] as const
export const ANALYTICS_TYPES = ['page_view', 'play_start', 'track_listen', 'ticket_click', 'booking_submit', 'product_view', 'add_to_bag', 'order_placed'] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]
export type AnalyticsType = (typeof ANALYTICS_TYPES)[number]
export const MAX_PER_LINE = 10
export const MIN_PASSWORD = 12
