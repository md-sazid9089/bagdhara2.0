import { randomBytes } from 'node:crypto'

import type { Payload, PayloadRequest } from 'payload'

import { releaseStock, takeStockAgain } from '@/hooks/commerce'
import { MAX_PAYMENT_ATTEMPTS } from '@/lib/constants'
import { runSql, sql, transaction } from '@/lib/db'
import { env, onlinePaymentsEnabled } from '@/lib/env'
import type { Order, Payment } from '@/types/payload'

import { notifyBand } from './notify'
import { OrderProblem } from './order-problem'
import { createSession, findValidationId, validate, validationMatches } from './sslcommerz'

export const newTransactionId = (orderNumber: string) => `${orderNumber}-${randomBytes(4).toString('hex')}`
export const holdUntil = () => new Date(Date.now() + env.PAYMENT_RESERVATION_MINUTES * 60_000).toISOString()

const attemptsOf = async (payload: Payload, orderId: number, req?: PayloadRequest) =>
  (await payload.find({ collection: 'payments', where: { order: { equals: orderId } }, sort: '-attempt', pagination: false, depth: 0, req })).docs

/** Our own code changes stock and payment states with this mark. Forms and the public API cannot set it. */
const SYSTEM = { systemChange: true }
const updateOrder = (req: PayloadRequest, id: number, data: Partial<Order>) =>
  req.payload.update({ collection: 'orders', id, data, req, context: SYSTEM, depth: 0 })

/** Takes the order row for this transaction. Every money or stock change starts here, so they happen one after another. */
async function lockOrder(req: PayloadRequest, id: number): Promise<Order> {
  await runSql(req, sql`SELECT id FROM orders WHERE id = ${id} FOR UPDATE`)
  return req.payload.findByID({ collection: 'orders', id, depth: 0, req })
}

/** Opens the payment page for the waiting attempt of an order. A refusal by the gateway is recorded, and the customer can try again. */
export async function startPayment(payload: Payload, order: Order): Promise<string> {
  if (!onlinePaymentsEnabled) throw new Error('SSLCommerz is not configured')
  const payment = (await attemptsOf(payload, order.id)).find(({ status }) => status === 'PENDING')
  if (!payment) throw new Error(`Order ${order.orderNumber} has no payment to start`)
  try {
    return await createSession(order, payment.transactionId)
  } catch (error) {
    await endAttempt(payload, payment, 'FAILED')
    throw error
  }
}

/** Closes an attempt that is still open. A later confirmation by the gateway wins over this. */
async function endAttempt(payload: Payload, { id, order }: Payment, status: 'FAILED' | 'CANCELLED') {
  await transaction(payload, async (req) => {
    const current = await lockOrder(req, Number(order))
    const attempts = await attemptsOf(payload, current.id, req)
    if (attempts.find((attempt) => attempt.id === id)?.status !== 'PENDING') return
    await payload.update({ collection: 'payments', id, data: { status }, req })
    if (attempts[0]!.id === id && current.paymentStatus === 'PENDING') await updateOrder(req, current.id, { paymentStatus: status })
  })
}

/**
 * The browser came back without a payment. This changes only what the customer sees: the stock stays held until
 * the time is over, and only the gateway can make an order paid. The private order link proves whose attempt it is.
 */
export async function recordReturn(payload: Payload, token: string, transactionId: string, status: string) {
  const ended = /^CANCEL/.test(status) ? 'CANCELLED' : status === 'FAILED' ? 'FAILED' : null
  if (!ended) return
  const { docs } = await payload.find({ collection: 'payments', where: { and: [{ transactionId: { equals: transactionId } }, { 'order.publicToken': { equals: token } }] }, limit: 1, depth: 0 })
  if (docs[0]) await endAttempt(payload, docs[0], ended)
}

type Settled = 'ignored' | 'already-settled' | 'unverified' | 'paid'

/** Checks a callback with SSLCommerz and records it. Safe to call any number of times, in any order, at any moment. */
export async function settlePayment(payload: Payload, callback: { transactionId: string; validationId?: string }): Promise<Settled> {
  if (!onlinePaymentsEnabled) return 'ignored'
  const payment = (await payload.find({ collection: 'payments', where: { transactionId: { equals: callback.transactionId } }, limit: 1, depth: 0 })).docs[0]
  if (!payment || payment.method !== 'SSLCOMMERZ') return 'ignored'
  if (payment.status === 'PAID' || payment.status === 'REFUNDED') return 'already-settled'

  // Without a validation ID nothing is proven. An unverified "failed" callback must not change the order.
  if (!callback.validationId) return 'unverified'
  const result = await validate(callback.validationId)
  if (!validationMatches(result, payment.transactionId, payment.amount)) {
    payload.logger.warn({ transactionId: payment.transactionId, status: result.status }, 'Payment validation did not match')
    return 'unverified'
  }

  const { outcome, attention, orderNumber } = await transaction(payload, async (req) => {
    const order = await lockOrder(req, Number(payment.order))
    const attempts = await attemptsOf(payload, order.id, req)
    const now = attempts.find(({ id }) => id === payment.id)
    if (now?.status === 'PAID' || now?.status === 'REFUNDED') return { outcome: 'already-settled' as const }
    await payload.update({
      collection: 'payments', id: payment.id, req,
      data: {
        status: 'PAID', verifiedAt: new Date().toISOString(), gatewayReference: result.bank_tran_id,
        gatewayResult: { status: result.status, val_id: result.val_id, amount: result.amount, currency: result.currency_type, risk_level: result.risk_level },
      },
    })

    // The money has arrived, so it is always recorded. What can still go wrong is given to staff instead of being hidden.
    let attention: Order['reconciliation'] = 'NONE'
    const change: Partial<Order> = { paymentStatus: 'PAID', reservationExpiresAt: null }
    if (attempts.some(({ id, status }) => id !== payment.id && (status === 'PAID' || status === 'REFUNDED'))) {
      attention = 'PAID_TWICE'
      delete change.paymentStatus
    } else if (order.status === 'CANCELLED') attention = 'PAID_AFTER_CANCEL'
    else if (!order.stockReleased || (await takeStockAgain(req, order))) Object.assign(change, { stockReleased: false, reservationStatus: 'TAKEN' })
    else attention = 'PAID_NO_STOCK'
    if (attention !== 'NONE') change.reconciliation = attention
    await updateOrder(req, order.id, change)
    return { outcome: 'paid' as const, attention, orderNumber: order.orderNumber }
  })
  if (attention && attention !== 'NONE') {
    payload.logger.warn({ order: orderNumber, attention }, 'A payment needs attention')
    await notifyBand(payload, `Payment needs attention: ${orderNumber}`, [['Order', orderNumber], ['Problem', attention.replaceAll('_', ' ').toLowerCase()], ['Transaction', payment.transactionId]])
  }
  return outcome
}

/** Asks the gateway about attempts whose notice may have been lost. Returns true when one of them was paid. */
async function catchUp(payload: Payload, attempts: Payment[]) {
  const results = await Promise.all(attempts.map(async ({ transactionId }) => {
    try {
      const validationId = await findValidationId(transactionId)
      return validationId ? await settlePayment(payload, { transactionId, validationId }) : null
    } catch (error) {
      payload.logger.warn({ err: error, transactionId }, 'The payment company could not be asked about a payment')
      return null
    }
  }))
  return results.some((result) => result === 'paid' || result === 'already-settled')
}

/** Why an order cannot be paid (again), or null when it can. */
export function retryProblem(order: Pick<Order, 'paymentMethod' | 'status' | 'paymentStatus'>, attempts: number) {
  if (order.paymentMethod !== 'SSLCOMMERZ') return 'This order is paid on delivery.'
  if (order.paymentStatus === 'PAID' || order.paymentStatus === 'REFUNDED') return 'This order is already paid.'
  if (order.status !== 'PENDING') return 'This order can no longer be paid online.'
  if (!onlinePaymentsEnabled) return 'Online payment is not available at the moment.'
  if (attempts >= MAX_PAYMENT_ATTEMPTS) return 'There were too many attempts to pay this order. Place a new order.'
  return null
}

/** Starts another payment for the same order. Whoever holds the private order link may do this. */
export async function retryPayment(payload: Payload, token: string): Promise<{ url: string } | { paid: true }> {
  const order = (await payload.find({ collection: 'orders', where: { publicToken: { equals: token } }, limit: 1, depth: 0 })).docs[0]
  if (!order) throw new OrderProblem('This order does not exist.', 404)
  const earlier = await attemptsOf(payload, order.id)
  const problem = retryProblem(order, earlier.length)
  if (problem) throw new OrderProblem(problem)
  // A payment may have gone through just now without a notice. Paying twice would be worse than waiting a second.
  if (await catchUp(payload, earlier.slice(0, 3))) return { paid: true }

  const renewed = await transaction(payload, async (req) => {
    const current = await lockOrder(req, order.id)
    const attempts = await attemptsOf(payload, order.id, req)
    const changed = retryProblem(current, attempts.length)
    if (changed) throw new OrderProblem(changed)
    const open = attempts.filter(({ status }) => status === 'PENDING')
    if (open.some(({ createdAt }) => Date.now() - new Date(createdAt).getTime() < 5_000)) throw new OrderProblem('The payment page is already opening.')
    if (current.stockReleased && !(await takeStockAgain(req, current))) {
      throw new OrderProblem('The time to pay was over, and something in this order has sold out since. Place a new order with what is left.')
    }
    for (const { id } of open) await payload.update({ collection: 'payments', id, data: { status: 'CANCELLED' }, req })
    await payload.create({
      collection: 'payments', req,
      data: { order: order.id, method: 'SSLCOMMERZ', status: 'PENDING', amount: current.total, currency: 'BDT', attempt: (attempts[0]?.attempt ?? 0) + 1, transactionId: newTransactionId(current.orderNumber) },
    })
    return updateOrder(req, order.id, { paymentStatus: 'PENDING', stockReleased: false, reservationStatus: 'HELD', reservationExpiresAt: holdUntil() })
  })
  return { url: await startPayment(payload, renewed) }
}

/**
 * Gives the stock of unpaid online orders back once their time is over. The rows are locked one by one and checked
 * again under the lock, so several servers and a payment that arrives at the same moment cannot do it twice.
 */
export async function releaseExpiredReservations(payload: Payload, { askGateway = false } = {}): Promise<number> {
  const due = await runSql({ payload } as never, sql`SELECT id FROM orders WHERE reservation_status = 'HELD' AND reservation_expires_at <= now() ORDER BY reservation_expires_at LIMIT 50`)
  let released = 0
  for (const { id } of due) {
    try {
      if (askGateway && onlinePaymentsEnabled) {
        const open = (await attemptsOf(payload, Number(id))).filter(({ status }) => status === 'PENDING')
        if (await catchUp(payload, open)) continue
      }
      released += await transaction(payload, async (req) => {
        const [row] = await runSql(req, sql`SELECT id FROM orders WHERE id = ${Number(id)} AND reservation_status = 'HELD' AND reservation_expires_at <= now() FOR UPDATE SKIP LOCKED`)
        if (!row) return 0
        const order = await payload.findByID({ collection: 'orders', id: Number(id), depth: 0, req })
        await releaseStock(req, order, 'RESERVATION_EXPIRED')
        await payload.update({ collection: 'payments', where: { and: [{ order: { equals: order.id } }, { status: { equals: 'PENDING' } }] }, data: { status: 'EXPIRED' }, req })
        await updateOrder(req, order.id, { paymentStatus: 'EXPIRED', stockReleased: true, reservationStatus: 'EXPIRED', reservationExpiresAt: null })
        return 1
      })
    } catch (error) {
      payload.logger.error({ err: error, order: id }, 'A reservation could not be released. The next run tries again.')
    }
  }
  return released
}
