import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'

import { SimplePage } from '@/components/layout/SimplePage'
import { PayAgain } from '@/components/order/PayAgain'
import { taka } from '@/lib/rules'
import { cms } from '@/services/payload'
import { retryProblem } from '@/services/payments'

export const metadata: Metadata = { title: 'Your order', robots: { index: false }, referrer: 'no-referrer' }

const STATUS: Record<string, string> = {
  PENDING: 'Received. We will call to confirm it.', CONFIRMED: 'Confirmed', PROCESSING: 'Being packed', SHIPPED: 'On its way', DELIVERED: 'Delivered', CANCELLED: 'Cancelled', RETURNED: 'Returned',
}
const PAYMENT: Record<string, string> = {
  UNPAID: 'Not paid yet', PENDING: 'Waiting for the payment to be confirmed', PAID: 'Paid', FAILED: 'The payment failed', CANCELLED: 'The payment was cancelled', EXPIRED: 'The time to pay is over', REFUNDED: 'Refunded',
}
const NOTE: Record<string, string> = {
  PAID_NO_STOCK: 'Your payment arrived after the time to pay was over, and something in your order has sold out since. We will contact you about a refund or a later delivery.',
  PAID_AFTER_CANCEL: 'Your payment arrived after the order was cancelled. We will contact you about a refund.',
  PAID_TWICE: 'We received two payments for this order. We will contact you about a refund of one of them.',
}
const clock = (value: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit' }).format(new Date(value))

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!z.uuid().safeParse(token).success) notFound()
  const payload = await cms()
  const { docs } = await payload.find({ collection: 'orders', where: { publicToken: { equals: token } }, limit: 1, depth: 0 })
  const order = docs[0]
  if (!order) notFound()
  const online = order.paymentMethod === 'SSLCOMMERZ'
  const attempts = online ? (await payload.count({ collection: 'payments', where: { order: { equals: order.id } } })).totalDocs : 0
  const payable = online && !retryProblem(order, attempts)
  const held = payable && order.reservationStatus === 'HELD' && order.reservationExpiresAt
  const status = payable ? 'Received. It waits for your payment.' : STATUS[order.status]
  // Whoever holds the link sees the order, but not the phone number or the street address.
  return (
    <SimplePage>
      <h1>{order.status === 'CANCELLED' ? 'This order is cancelled' : `Thank you, ${order.customer.name}`}</h1>
      <div className="tw:!mt-8 tw:grid tw:gap-10 tw:lg:grid-cols-2">
        <div>
          <p className="lede">Order <b>{order.orderNumber}</b></p>
          {order.containsSamples && <p className="sample"><b>Development order.</b> It contains sample products and will not be delivered.</p>}
          <dl className="totals tw:!mt-6">
            <dt>Status</dt><dd>{status}</dd>
            <dt>Payment</dt><dd>{order.paymentMethod === 'COD' && order.paymentStatus === 'UNPAID' ? 'Cash on delivery' : PAYMENT[order.paymentStatus]}</dd>
            <dt>Delivery to</dt><dd>{order.customer.city}</dd>
          </dl>
          {NOTE[order.reconciliation] && <p className="tw:!mt-6" role="status">{NOTE[order.reconciliation]}</p>}
          {payable && (
            <>
              <p className="tw:!mt-6">{held ? `We hold your items until ${clock(order.reservationExpiresAt!)} (Bangladesh time).` : 'We no longer hold your items. You can still pay if they are in stock.'}</p>
              {order.paymentStatus === 'PENDING' && <p className="tw:!mt-2">Have you just paid? Then wait a minute and open this page again.</p>}
              <PayAgain token={token} label={order.paymentStatus === 'PENDING' ? 'Open the payment page' : 'Pay again'} />
            </>
          )}
          <Link className="btn tw:!mt-8" href="/#merch">Back to the merch</Link>
        </div>
        <div>
          <ul className="goods tw:!mt-0">
            {order.items.map((item) => (
              <li key={item.id}><span>{item.quantity} × {item.productName}{item.variantLabel && `, ${item.variantLabel}`}</span><b>{taka(item.lineTotal)}</b></li>
            ))}
          </ul>
          <dl className="totals">
            <dt>Subtotal</dt><dd>{taka(order.subtotal)}</dd>
            <dt>Delivery</dt><dd>{taka(order.deliveryCharge)}</dd>
            <dt className="sum">Total</dt><dd className="sum">{taka(order.total)}</dd>
          </dl>
        </div>
      </div>
    </SimplePage>
  )
}
