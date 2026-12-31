import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'

import { SimplePage } from '@/components/layout/SimplePage'
import { taka } from '@/lib/rules'
import { cms } from '@/services/payload'

export const metadata: Metadata = { title: 'Your order', robots: { index: false }, referrer: 'no-referrer' }

const STATUS: Record<string, string> = {
  PENDING: 'Received. We will call to confirm it.', CONFIRMED: 'Confirmed', PROCESSING: 'Being packed', SHIPPED: 'On its way', DELIVERED: 'Delivered', CANCELLED: 'Cancelled', RETURNED: 'Returned',
}
const PAYMENT: Record<string, string> = { UNPAID: 'Not paid yet', PENDING: 'Waiting for the payment to be confirmed', PAID: 'Paid', FAILED: 'The payment failed', REFUNDED: 'Refunded' }

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!z.uuid().safeParse(token).success) notFound()
  const { docs } = await (await cms()).find({ collection: 'orders', where: { publicToken: { equals: token } }, limit: 1, depth: 0 })
  const order = docs[0]
  if (!order) notFound()
  // Whoever holds the link sees the order, but not the phone number or the street address.
  return (
    <SimplePage>
      <h1>{order.status === 'CANCELLED' ? 'This order is cancelled' : `Thank you, ${order.customer.name}`}</h1>
      <div className="tw:!mt-8 tw:grid tw:gap-10 tw:lg:grid-cols-2">
        <div>
          <p className="lede">Order <b>{order.orderNumber}</b></p>
          {order.containsSamples && <p className="sample"><b>Development order.</b> It contains sample products and will not be delivered.</p>}
          <dl className="totals tw:!mt-6">
            <dt>Status</dt><dd>{STATUS[order.status]}</dd>
            <dt>Payment</dt><dd>{order.paymentMethod === 'COD' && order.paymentStatus === 'UNPAID' ? 'Cash on delivery' : PAYMENT[order.paymentStatus]}</dd>
            <dt>Delivery to</dt><dd>{order.customer.city}</dd>
          </dl>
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
