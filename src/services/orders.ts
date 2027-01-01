import { randomBytes, randomUUID } from 'node:crypto'

import type { Payload } from 'payload'

import { env, onlinePaymentsEnabled } from '@/lib/env'
import { runSql, sql, transaction } from '@/lib/db'
import type { Order, Product, ProductVariant } from '@/types/payload'

import { OrderProblem } from './order-problem'
import { holdUntil, newTransactionId, releaseExpiredReservations } from './payments'
import type { OrderInput } from './schemas'

export { OrderProblem }

const orderNumber = () => {
  const day = new Date().toISOString().slice(2, 10).replaceAll('-', '')
  return `BD-${day}-${randomBytes(3).toString('hex').toUpperCase()}`
}

const findBySubmission = async (payload: Payload, key: string) =>
  (await payload.find({ collection: 'orders', where: { submissionKey: { equals: key } }, limit: 1, depth: 0 })).docs[0]

/**
 * Creates an order from server-side prices and reserves its stock in one transaction.
 * Sending the same submission key again returns the first order.
 */
export async function placeOrder(payload: Payload, input: OrderInput): Promise<{ order: Order; repeated: boolean }> {
  const earlier = await findBySubmission(payload, input.submissionKey)
  if (earlier) return { order: earlier, repeated: true }

  const shop = await payload.findGlobal({ slug: 'shop-settings', depth: 0 })
  if (!shop.checkoutOpen) throw new OrderProblem('The shop is not taking orders yet.')
  if (input.paymentMethod === 'SSLCOMMERZ' && !onlinePaymentsEnabled) throw new OrderProblem('Online payment is not available.')
  const deliveryCharge = input.customer.zone === 'inside' ? shop.deliveryInside : shop.deliveryOutside
  if (typeof deliveryCharge !== 'number') throw new OrderProblem('Delivery is not set up for this area yet.')

  // Stock whose payment time is over is free again, even when the scheduled clean-up has not run yet.
  await releaseExpiredReservations(payload)

  const quantities = new Map<number, number>()
  for (const { variantId, quantity } of input.items) quantities.set(variantId, (quantities.get(variantId) ?? 0) + quantity)
  // A fixed order keeps two simultaneous checkouts from blocking each other.
  const ids = [...quantities.keys()].sort((a, b) => a - b)

  try {
    const order = await transaction(payload, async (req) => {
      // Lock the stock rows before writing anything that points at them, so parallel orders wait in line.
      const stock = new Map<number, number>()
      for (const id of ids) {
        const [row] = await runSql(req, sql`SELECT stock FROM product_variants WHERE id = ${id} FOR UPDATE`)
        stock.set(id, Number(row?.stock ?? 0))
      }
      const variants = await payload.find({ collection: 'product-variants', where: { id: { in: ids } }, depth: 1, pagination: false, req })
      const byId = new Map(variants.docs.map((doc) => [doc.id, doc as ProductVariant & { product: Product }]))
      const items = ids.map((id) => {
        const variant = byId.get(id)
        const product = variant?.product
        if (!variant?.active || !product || product._status !== 'published' || (product.isSample && !env.DEMO_CONTENT)) {
          throw new OrderProblem('One of the products in your bag is no longer available.')
        }
        const quantity = quantities.get(id)!
        const left = stock.get(id)!
        if (left < quantity) throw new OrderProblem(`${product.name}${variant.label ? `, ${variant.label}` : ''}: only ${left} left.`)
        const line = {
          product: product.id, variant: id, productName: product.name, variantLabel: variant.label, sku: variant.sku,
          unitPrice: product.price, quantity, lineTotal: product.price * quantity,
        }
        return { line, isSample: Boolean(product.isSample) }
      })
      const subtotal = items.reduce((sum, item) => sum + item.line.lineTotal, 0)
      const total = subtotal + deliveryCharge
      if (total !== input.expectedTotal) throw new OrderProblem('A price changed while you were shopping. Check your bag and try again.')

      const created = await payload.create({
        collection: 'orders', req, depth: 0,
        data: {
          orderNumber: orderNumber(), publicToken: randomUUID(), submissionKey: input.submissionKey,
          status: 'PENDING', paymentStatus: input.paymentMethod === 'COD' ? 'UNPAID' : 'PENDING', paymentMethod: input.paymentMethod,
          ...(input.paymentMethod === 'COD' ? { reservationStatus: 'TAKEN' } : { reservationStatus: 'HELD', reservationExpiresAt: holdUntil() }), reconciliation: 'NONE',
          customer: input.customer, items: items.map((item) => item.line),
          subtotal, deliveryCharge, total, containsSamples: env.CLIENT_REVIEW || items.some((item) => item.isSample),
        },
      })
      for (const { line: item } of items) {
        await payload.create({
          collection: 'inventory-movements', req,
          data: { variant: item.variant, change: -item.quantity, reason: 'ORDER', order: created.id },
        })
      }
      await payload.create({
        collection: 'payments', req,
        data: { order: created.id, method: input.paymentMethod, status: created.paymentStatus, amount: total, currency: 'BDT', attempt: 1, transactionId: newTransactionId(created.orderNumber) },
      })
      return created
    })
    return { order, repeated: false }
  } catch (error) {
    if (error instanceof OrderProblem) throw error
    // Two identical submissions at once: the unique key let only one through.
    const winner = await findBySubmission(payload, input.submissionKey)
    if (winner) return { order: winner, repeated: true }
    throw error
  }
}
