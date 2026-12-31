import { APIError, type CollectionAfterChangeHook, type CollectionBeforeChangeHook, type CollectionBeforeDeleteHook } from 'payload'

import { runSql, sql } from '@/lib/db'
import type { OrderStatus } from '@/lib/constants'
import { canMoveOrder, releasesStock } from '@/lib/rules'

const idOf = (value: unknown): number => Number(value && typeof value === 'object' ? (value as { id: number }).id : value)
const refuse = (message: string) => new APIError(message, 400, undefined, true)

/** Changes stock and writes the movement together. The database refuses to go below zero. */
export const applyMovement: CollectionBeforeChangeHook = async ({ data, operation, req, context }) => {
  if (operation !== 'create') return data
  data.by = req.user?.id
  // Hooks run before the fields are checked, so an empty form must not reach the database.
  if (!Number.isInteger(data.change) || !data.change || !Number.isInteger(idOf(data.variant))) return data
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

/** A variant that was never sold can go, together with its own stock records. A sold one stays for the order history. */
export const deleteUnsoldVariant: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const orders = await req.payload.count({ collection: 'orders', where: { 'items.variant': { equals: id } }, req })
  if (orders.totalDocs) throw refuse('This variant is part of an order, so it cannot be deleted. Switch off "Active" to stop selling it.')
  await runSql(req, sql`DELETE FROM inventory_movements WHERE variant_id = ${Number(id)}`)
}
export const deleteUnsoldVariants: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const orders = await req.payload.count({ collection: 'orders', where: { 'items.product': { equals: id } }, req })
  if (orders.totalDocs) throw refuse('This product is part of an order, so it cannot be deleted. Unpublish it to take it off the website.')
  const { docs } = await req.payload.find({ collection: 'product-variants', where: { product: { equals: id } }, depth: 0, pagination: false, req })
  for (const variant of docs) await req.payload.delete({ collection: 'product-variants', id: variant.id, req })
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
