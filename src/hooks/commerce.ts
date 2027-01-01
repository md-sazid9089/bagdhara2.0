import { APIError, type CollectionAfterChangeHook, type CollectionBeforeChangeHook, type CollectionBeforeDeleteHook, type PayloadRequest } from 'payload'

import { runSql, sql } from '@/lib/db'
import type { OrderEmail, OrderStatus } from '@/lib/constants'
import { canMoveOrder, releasesStock } from '@/lib/rules'
import { queueEmail } from '@/services/order-emails'
import type { Order } from '@/types/payload'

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

/** Gives the stock of an order back. The caller holds the order row, which makes sure that this happens once. */
export async function releaseStock(req: PayloadRequest, order: Pick<Order, 'id' | 'items'>, reason: 'ORDER_RELEASED' | 'RESERVATION_EXPIRED') {
  for (const item of inLockOrder(order.items)) {
    await req.payload.create({ collection: 'inventory-movements', data: { variant: item.variant, change: item.quantity, reason, order: order.id }, req })
  }
}

/** Takes the stock again for an order that had given it back. Takes everything or nothing, and never below zero. */
export async function takeStockAgain(req: PayloadRequest, order: Pick<Order, 'id' | 'items'>): Promise<boolean> {
  const items = inLockOrder(order.items)
  if (items.length < order.items.length) return false // a product no longer exists
  const needed = new Map<number, number>()
  for (const { variant, quantity } of items) needed.set(variant, (needed.get(variant) ?? 0) + quantity)
  for (const [variant, quantity] of needed) {
    const [row] = await runSql(req, sql`SELECT stock FROM product_variants WHERE id = ${variant} FOR UPDATE`)
    if (Number(row?.stock ?? 0) < quantity) return false
  }
  for (const item of items) {
    await req.payload.create({ collection: 'inventory-movements', data: { variant: item.variant, change: -item.quantity, reason: 'RESERVED_AGAIN', order: order.id }, req })
  }
  return true
}
/** Everyone locks stock rows in the same order, so two orders never wait for each other. */
const inLockOrder = (items: Order['items']) =>
  items.filter((item) => item.variant).map((item) => ({ variant: idOf(item.variant), quantity: item.quantity })).sort((a, b) => a.variant - b.variant)

export const enforceOrderRules: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  if (operation !== 'update' || !originalDoc) return data
  // Lock the row and read the committed state, so two people cannot release the same stock twice.
  const [current] = await runSql(
    req,
    sql`SELECT status, payment_status, payment_method, stock_released, reservation_status, reservation_expires_at, reconciliation FROM orders WHERE id = ${originalDoc.id} FOR UPDATE`,
  )
  const from = (current?.status ?? originalDoc.status) as OrderStatus
  const to = (data.status ?? from) as OrderStatus
  if (!canMoveOrder(from, to)) {
    throw refuse(`An order cannot go from ${from.toLowerCase()} to ${to.toLowerCase()}.`)
  }
  // The dashboard sends the whole form back. These fields may have moved on since it was opened.
  if (!req.context.systemChange) {
    data.reservationStatus = current?.reservation_status
    data.reservationExpiresAt = current?.reservation_expires_at
    data.stockReleased = current?.stock_released
    if (data.reconciliation && data.reconciliation !== current?.reconciliation && data.reconciliation !== 'RESOLVED') data.reconciliation = current?.reconciliation
  }
  const online = current?.payment_method === 'SSLCOMMERZ'
  if (online && data.paymentStatus && data.paymentStatus !== current.payment_status && !req.context.systemChange) {
    if (data.paymentStatus === 'PAID') throw refuse('Online payments are marked paid only after SSLCommerz confirms them.')
    if (data.paymentStatus !== 'REFUNDED') {
      throw refuse('The payment status of an online order changes by itself. You can only mark a paid order as refunded.')
    }
    if (current.payment_status !== 'PAID') throw refuse('Only a paid order can be marked as refunded.')
  }
  const goesOn = to !== from && !releasesStock(to)
  if (goesOn && online && (data.paymentStatus ?? current.payment_status) !== 'PAID') {
    throw refuse('This online order is not paid yet. It can only be cancelled.')
  }
  if (goesOn && current?.stock_released) {
    if (!(await takeStockAgain(req, originalDoc as Order))) throw refuse('There is not enough stock for this order any more. Restock it or refund the customer.')
    Object.assign(data, { stockReleased: false, reservationStatus: 'TAKEN' })
  }
  if (releasesStock(to)) {
    if (!current?.stock_released) await releaseStock(req, originalDoc as Order, 'ORDER_RELEASED')
    Object.assign(data, { stockReleased: true, reservationStatus: 'RETURNED', reservationExpiresAt: null })
  }
  return data
}

const EMAIL_FOR: Partial<Record<OrderStatus, OrderEmail>> = { CONFIRMED: 'CONFIRMED', SHIPPED: 'SHIPPED', DELIVERED: 'DELIVERED', CANCELLED: 'CANCELLED' }
/** Notes which emails are due, in the same transaction as the change itself. Sending happens later. */
export const queueOrderEmails: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req }) => {
  if (!doc.customer?.email) return doc
  const due = new Set<OrderEmail>()
  if (operation === 'create') due.add('RECEIVED')
  else {
    const kind = EMAIL_FOR[doc.status as OrderStatus]
    if (kind && doc.status !== previousDoc?.status) due.add(kind)
    if (doc.paymentStatus === 'PAID' && previousDoc?.paymentStatus !== 'PAID') due.add('PAID')
  }
  for (const kind of due) await queueEmail(req, doc.id, kind)
  return doc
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
