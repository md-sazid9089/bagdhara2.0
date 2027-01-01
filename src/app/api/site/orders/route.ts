import { after } from 'next/server'

import { problem, readJson } from '@/lib/http'
import { recordEvent } from '@/services/analytics'
import { notifyBand } from '@/services/notify'
import { OrderProblem, placeOrder } from '@/services/orders'
import { cms } from '@/services/payload'
import { withinLimit } from '@/services/rate-limit'
import { orderSchema } from '@/services/schemas'
import { deliverOrderEmails } from '@/services/order-emails'
import { startPayment } from '@/services/payments'

export async function POST(request: Request) {
  const parsed = await readJson(request, orderSchema)
  if ('response' in parsed) return parsed.response
  const payload = await cms()
  try {
    if (!(await withinLimit(payload, request.headers, 'order', 20, 3600))) return problem('Too many orders. Try again in an hour.', 429)
    const { order, repeated } = await placeOrder(payload, parsed.data)
    const orderUrl = `/order/${order.publicToken}`

    if (!repeated) {
      await recordEvent(payload, { type: 'order_placed', path: '/checkout' })
      const notificationStatus = await notifyBand(payload, `New order ${order.orderNumber}`, [
        ['Order', order.orderNumber], ['Total', `BDT ${order.total}`], ['Payment', order.paymentMethod],
        ['Items', order.items.map((item) => `${item.quantity} x ${item.productName} ${item.variantLabel ?? ''}`.trim()).join(', ')],
      ])
      await payload
        .update({ collection: 'orders', id: order.id, data: { notificationStatus } })
        .catch((error) => payload.logger.error({ err: error, id: order.id }, 'Notification status was not saved'))
    }
    after(() => deliverOrderEmails(payload))
    if (order.paymentMethod === 'SSLCOMMERZ' && order.paymentStatus === 'PENDING') {
      try {
        return Response.json({ url: await startPayment(payload, order) }, { status: 201 })
      } catch (error) {
        payload.logger.error({ err: error, order: order.orderNumber }, 'Payment session failed')
      }
    }
    return Response.json({ url: orderUrl }, { status: repeated ? 200 : 201 })
  } catch (error) {
    if (error instanceof OrderProblem) return problem(error.message, error.status)
    payload.logger.error({ err: error }, 'Order failed')
    return problem('The order could not be saved. Nothing was charged. Please try again.', 500)
  }
}
