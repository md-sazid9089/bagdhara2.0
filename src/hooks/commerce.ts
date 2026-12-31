import { APIError, type CollectionAfterChangeHook, type CollectionBeforeChangeHook } from 'payload'

import { runSql, sql } from '@/lib/db'
import type { OrderStatus } from '@/lib/constants'
import { canMoveOrder, releasesStock } from '@/lib/rules'

const idOf = (value: unknown): number => Number(value && typeof value === 'object' ? (value as { id: number }).id : value)
const refuse = (message: string) => new APIError(message, 400, undefined, true)

/** Changes stock and writes the movement together. The database refuses to go below zero. */
export const applyMovement: CollectionBeforeChangeHook = async ({ data, operation, req, context }) => {
  if (operation !== 'create') return data
  data.by = req.user?.id
  if (context.stockAlreadySet) return data
  const [row] = await runSql(
    req,
    sql`UPDATE product_variants SET stock = stock + ${data.change}, updated_at = now()
        WHERE id = ${idOf(data.variant)} AND stock + ${data.change} >= 0 RETURNING stock`,
  )
  if (!row) throw refuse('There is not enough stock for this change.')
  data.stockAfter = Number(row.stock)
  return data
}

export const recordInitialStock: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  if (operation === 'create' && doc.stock > 0) {
    await req.payload.create({
      collection: 'inventory-movements',
      data: { variant: doc.id, change: doc.stock, reason: 'INITIAL', stockAfter: doc.stock },
      context: { stockAlreadySet: true },
      req,
    })
  }
  return doc
}

export const enforceOrderRules: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  if (operation !== 'update' || !originalDoc) return data
  // Lock the row and read the committed state, so two people cannot release the same stock twice.
  const [current] = await runSql(
    req,
    sql`SELECT status, payment_status, payment_method, stock_released FROM orders WHERE id = ${originalDoc.id} FOR UPDATE`,
  )
  const from = (current?.status ?? originalDoc.status) as OrderStatus
  const to = (data.status ?? from) as OrderStatus
  if (!canMoveOrder(from, to)) {
    throw refuse(`An order cannot go from ${from.toLowerCase()} to ${to.toLowerCase()}.`)
  }
  if (
    current?.payment_method === 'SSLCOMMERZ' && data.paymentStatus === 'PAID' &&
    current.payment_status !== 'PAID' && !req.context.paymentVerified
  ) {
    throw refuse('Online payments are marked paid only after SSLCommerz confirms them.')
  }
  if (releasesStock(to) && !current?.stock_released) {
    for (const item of originalDoc.items ?? []) {
      if (!item.variant) continue
      await req.payload.create({
        collection: 'inventory-movements',
        data: { variant: idOf(item.variant), change: item.quantity, reason: 'ORDER_RELEASED', order: originalDoc.id },
        req,
      })
    }
    data.stockReleased = true
  }
  return data
}

/** Keeps the cash-on-delivery payment record in step with the order. */
export const syncPayments: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req }) => {
  if (operation === 'update' && doc.paymentMethod === 'COD' && doc.paymentStatus !== previousDoc?.paymentStatus) {
    await req.payload.update({
      collection: 'payments',
      where: { order: { equals: doc.id } },
      data: { status: doc.paymentStatus, verifiedAt: doc.paymentStatus === 'PAID' ? new Date().toISOString() : null },
      req,
    })
  }
  return doc
}
