import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { runSql, sql } from '@/lib/db'
import { deliverOrderEmails } from '@/services/order-emails'
import { placeOrder } from '@/services/orders'
import { recordReturn, releaseExpiredReservations, retryPayment, settlePayment, startPayment } from '@/services/payments'
import type { Order, User } from '@/types/payload'

import { startGateway } from '../support/gateway.mjs'

vi.hoisted(() => {
  process.env.DATABASE_URL += '_payments'
  Object.assign(process.env, { SSLCOMMERZ_ENABLED: 'true', SSLCOMMERZ_STORE_ID: 'test', SSLCOMMERZ_STORE_PASSWORD: 'test', SSLCOMMERZ_LOCAL_URL: 'http://127.0.0.1:4911', EMAIL_CAPTURE_DIR: '/tmp/bagdhara-test-mail' })
})

let payload: Payload
let gateway: Awaited<ReturnType<typeof startGateway>>
let variantId = 0
let product = 0
let staff: User & { collection: 'users' }

beforeAll(async () => {
  gateway = await startGateway(4911)
  payload = await getPayload({ config })
  staff = { ...(await payload.create({ collection: 'users', data: { name: 'Shop', email: 'shop@example.test', password: 'integration-pass', role: 'SHOP_MANAGER' } })), collection: 'users' }
  await payload.updateGlobal({ slug: 'shop-settings', data: { checkoutOpen: true, deliveryInside: 60, deliveryOutside: 120 } })
  product = (await payload.create({ collection: 'products', data: { name: 'Shirt', price: 250, category: 'Test', text: 'x', artwork: 'tee', _status: 'published' } })).id
})
beforeEach(async () => {
  gateway.state.down = false
  variantId = (await payload.create({ collection: 'product-variants', data: { product, sku: crypto.randomUUID(), stock: 5 } })).id
})
afterAll(async () => { await payload?.destroy(); await gateway?.close() })

const stock = async () => (await payload.findByID({ collection: 'product-variants', id: variantId })).stock
const reload = (id: number) => payload.findByID({ collection: 'orders', id, depth: 0 })
const attempts = async (id: number) => (await payload.find({ collection: 'payments', where: { order: { equals: id } }, sort: 'attempt', depth: 0 })).docs
const movements = async (id: number) => (await payload.find({ collection: 'inventory-movements', where: { order: { equals: id } }, sort: 'id', depth: 0 })).docs.map(({ reason, change }) => `${reason} ${change}`)
const timeOver = (id: number) => runSql({ payload } as never, sql`UPDATE orders SET reservation_expires_at = now() - interval '1 second' WHERE id = ${id}`)
const settle = (order: string) => settlePayment(payload, { transactionId: order, validationId: `val-${order}` })
const mails = async (id: number) => (await payload.find({ collection: 'order-emails', where: { order: { equals: id } }, sort: 'id', depth: 0 })).docs

async function buy(paymentMethod: 'COD' | 'SSLCOMMERZ' = 'SSLCOMMERZ', quantity = 2) {
  const { order } = await placeOrder(payload, {
    submissionKey: crypto.randomUUID(), paymentMethod, items: [{ variantId, quantity }], expectedTotal: 250 * quantity + 60,
    customer: { name: 'রিমা <b>', phone: '01712345678', email: 'fan@example.test', address: 'Road 1', city: 'Chattogram', zone: 'inside' },
  })
  if (paymentMethod === 'SSLCOMMERZ') await startPayment(payload, order)
  return { order, transaction: (await attempts(order.id))[0]!.transactionId }
}
const pay = (transaction: string) => { gateway.sessions.get(transaction)!.paid = true; return transaction }

describe('reservations', () => {
  it('hold the stock for 15 minutes and then give it back once, however many servers clean up', async () => {
    const { order } = await buy()
    expect(order.reservationStatus).toBe('HELD')
    const minutes = (new Date(order.reservationExpiresAt!).getTime() - Date.now()) / 60_000
    expect(minutes).toBeGreaterThan(14.5)
    expect(minutes).toBeLessThanOrEqual(15)
    expect(await releaseExpiredReservations(payload)).toBe(0)
    expect(await stock()).toBe(3)

    await timeOver(order.id)
    const released = await Promise.all(Array.from({ length: 6 }, () => releaseExpiredReservations(payload, { askGateway: true })))
    expect(released.reduce((sum, count) => sum + count, 0)).toBe(1)
    expect(await stock()).toBe(5)
    expect(await movements(order.id)).toEqual(['ORDER -2', 'RESERVATION_EXPIRED 2'])
    expect(await reload(order.id)).toMatchObject({ status: 'PENDING', paymentStatus: 'EXPIRED', reservationStatus: 'EXPIRED', stockReleased: true })
    expect((await attempts(order.id))[0]!.status).toBe('EXPIRED')
    // Cancelling afterwards must not return the stock a second time.
    await payload.update({ collection: 'orders', id: order.id, data: { status: 'CANCELLED' }, user: staff, overrideAccess: false })
    expect(await stock()).toBe(5)
  })
  it('leave cash on delivery alone', async () => {
    const { order } = await buy('COD')
    expect(order).toMatchObject({ reservationStatus: 'TAKEN', paymentStatus: 'UNPAID' })
    expect(order.reservationExpiresAt).toBeFalsy()
    await releaseExpiredReservations(payload)
    expect(await stock()).toBe(3)
    await payload.update({ collection: 'orders', id: order.id, data: { status: 'CONFIRMED' }, user: staff, overrideAccess: false })
    expect(await stock()).toBe(3)
  })
  it('free themselves for the next buyer without any scheduled job', async () => {
    const first = await buy('SSLCOMMERZ', 5)
    await expect(buy('COD', 1)).rejects.toThrow('only 0 left')
    await timeOver(first.order.id)
    await buy('COD', 1)
    expect(await stock()).toBe(4)
  })
  it('never sell too much when buying, expiring and paying happen together', async () => {
    const first = await buy('SSLCOMMERZ', 3)
    await timeOver(first.order.id)
    pay(first.transaction)
    await Promise.allSettled([settle(first.transaction), releaseExpiredReservations(payload), buy('COD', 3), buy('COD', 3), releaseExpiredReservations(payload), settle(first.transaction)])
    const taken = (await payload.find({ collection: 'orders', where: { and: [{ 'items.variant': { equals: variantId } }, { reservationStatus: { in: ['HELD', 'TAKEN'] } }] }, depth: 0 })).docs.reduce((sum, { items }) => sum + items[0]!.quantity, 0)
    expect(taken).toBe(3)
    expect(await stock()).toBe(2)
    const after = await reload(first.order.id)
    expect(after.paymentStatus).toBe('PAID')
    expect([after.reservationStatus, after.reconciliation]).toEqual(after.reservationStatus === 'TAKEN' ? ['TAKEN', 'NONE'] : ['EXPIRED', 'PAID_NO_STOCK'])
  })
  it('ask the payment company before they expire, in case its notice was lost', async () => {
    const { order, transaction } = await buy()
    pay(transaction)
    await timeOver(order.id)
    await releaseExpiredReservations(payload, { askGateway: true })
    expect(await reload(order.id)).toMatchObject({ paymentStatus: 'PAID', reservationStatus: 'TAKEN' })
    expect(await stock()).toBe(3)
  })
  it('expire also while the payment company is down', async () => {
    const { order } = await buy()
    await timeOver(order.id)
    gateway.state.down = true
    await releaseExpiredReservations(payload, { askGateway: true })
    expect(await stock()).toBe(5)
  })
})

describe('late payments', () => {
  it('take the stock again when it is still there', async () => {
    const { order, transaction } = await buy()
    await timeOver(order.id)
    await releaseExpiredReservations(payload)
    expect(await settle(pay(transaction))).toBe('paid')
    expect(await settle(transaction)).toBe('already-settled')
    expect(await reload(order.id)).toMatchObject({ paymentStatus: 'PAID', reservationStatus: 'TAKEN', reconciliation: 'NONE', stockReleased: false })
    expect(await stock()).toBe(3)
    expect(await movements(order.id)).toEqual(['ORDER -2', 'RESERVATION_EXPIRED 2', 'RESERVED_AGAIN -2'])
  })
  it('are marked for staff when the stock is gone, and can go on after a restock', async () => {
    const { order, transaction } = await buy()
    await timeOver(order.id)
    await buy('COD', 5)
    expect(await settle(pay(transaction))).toBe('paid')
    expect(await stock()).toBe(0)
    expect(await reload(order.id)).toMatchObject({ paymentStatus: 'PAID', reservationStatus: 'EXPIRED', reconciliation: 'PAID_NO_STOCK' })
    const confirm = () => payload.update({ collection: 'orders', id: order.id, data: { status: 'CONFIRMED', reconciliation: 'RESOLVED' }, user: staff, overrideAccess: false })
    await expect(confirm()).rejects.toThrow('not enough stock')
    await payload.create({ collection: 'inventory-movements', data: { variant: variantId, change: 2, reason: 'RESTOCK' } })
    await confirm()
    expect(await reload(order.id)).toMatchObject({ status: 'CONFIRMED', reservationStatus: 'TAKEN', reconciliation: 'RESOLVED' })
    expect(await stock()).toBe(0)
  })
  it('do not revive a cancelled order', async () => {
    const { order, transaction } = await buy()
    await payload.update({ collection: 'orders', id: order.id, data: { status: 'CANCELLED' } })
    await settle(pay(transaction))
    expect(await reload(order.id)).toMatchObject({ status: 'CANCELLED', paymentStatus: 'PAID', reconciliation: 'PAID_AFTER_CANCEL', reservationStatus: 'RETURNED' })
    expect(await stock()).toBe(5)
  })
})

describe('paying again', () => {
  it('keeps the order and adds an attempt with its own number', async () => {
    const { order, transaction } = await buy()
    await recordReturn(payload, order.publicToken, transaction, 'FAILED')
    expect(await reload(order.id)).toMatchObject({ paymentStatus: 'FAILED', reservationStatus: 'HELD' })
    const before = (await payload.count({ collection: 'orders' })).totalDocs
    const result = await retryPayment(payload, order.publicToken)
    const list = await attempts(order.id)
    expect(list.map(({ attempt, status }) => [attempt, status])).toEqual([[1, 'FAILED'], [2, 'PENDING']])
    expect(list[1]!.transactionId).not.toBe(transaction)
    expect(result).toEqual({ url: `http://127.0.0.1:4911/pay/${list[1]!.transactionId}` })
    expect((await payload.count({ collection: 'orders' })).totalDocs).toBe(before)
    expect(await stock()).toBe(3) // still held, so nothing is taken twice
    expect(await settle(pay(list[1]!.transactionId))).toBe('paid')
    await expect(retryPayment(payload, order.publicToken)).rejects.toThrow('already paid')
  })
  it('opens one payment for two quick clicks', async () => {
    const { order, transaction } = await buy()
    await recordReturn(payload, order.publicToken, transaction, 'CANCELLED')
    const results = await Promise.allSettled([1, 2, 3].map(() => retryPayment(payload, order.publicToken)))
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
    expect(await attempts(order.id)).toHaveLength(2)
  })
  it('takes the stock again after the time was over, or says that it is gone', async () => {
    const { order } = await buy()
    await timeOver(order.id)
    await releaseExpiredReservations(payload)
    await retryPayment(payload, order.publicToken)
    expect(await reload(order.id)).toMatchObject({ paymentStatus: 'PENDING', reservationStatus: 'HELD', stockReleased: false })
    expect(await stock()).toBe(3)
    await timeOver(order.id)
    await buy('COD', 4)
    await expect(retryPayment(payload, order.publicToken)).rejects.toThrow('sold out since')
    expect(await stock()).toBe(1)
    expect(await attempts(order.id)).toHaveLength(2)
  })
  it('notices a payment whose notice was lost instead of charging twice', async () => {
    const { order, transaction } = await buy()
    pay(transaction)
    expect(await retryPayment(payload, order.publicToken)).toEqual({ paid: true })
    expect(await attempts(order.id)).toHaveLength(1)
    expect((await reload(order.id)).paymentStatus).toBe('PAID')
  })
  it('records two real payments and marks one for a refund', async () => {
    const { order, transaction } = await buy()
    await recordReturn(payload, order.publicToken, transaction, 'FAILED')
    await retryPayment(payload, order.publicToken)
    const second = (await attempts(order.id))[1]!.transactionId
    await Promise.all([settle(pay(second)), settle(pay(transaction))])
    expect((await attempts(order.id)).map(({ status }) => status)).toEqual(['PAID', 'PAID'])
    expect(await reload(order.id)).toMatchObject({ paymentStatus: 'PAID', reconciliation: 'PAID_TWICE' })
    expect(await stock()).toBe(3)
  })
  it('is refused for other orders, and needs the private link', async () => {
    const cod = await buy('COD')
    await expect(retryPayment(payload, cod.order.publicToken)).rejects.toThrow('paid on delivery')
    await expect(retryPayment(payload, crypto.randomUUID())).rejects.toThrow('does not exist')
    const mine = await buy('SSLCOMMERZ', 1)
    await recordReturn(payload, cod.order.publicToken, mine.transaction, 'FAILED')
    expect((await reload(mine.order.id)).paymentStatus).toBe('PENDING')
  })
  it('records a refusal by the payment company, and the customer can go on', async () => {
    const { order, transaction } = await buy()
    await recordReturn(payload, order.publicToken, transaction, 'FAILED')
    gateway.state.down = true
    await expect(retryPayment(payload, order.publicToken)).rejects.toThrow()
    expect((await reload(order.id)).paymentStatus).toBe('FAILED')
    gateway.state.down = false
    expect(await retryPayment(payload, order.publicToken)).toHaveProperty('url')
  })
  it('a late "failed" message cannot undo a payment', async () => {
    const { order, transaction } = await buy()
    await settle(pay(transaction))
    await recordReturn(payload, order.publicToken, transaction, 'FAILED')
    expect((await reload(order.id)).paymentStatus).toBe('PAID')
  })
  it('staff cannot fake a payment or send out an unpaid online order', async () => {
    const { order } = await buy()
    const change = (data: Partial<Order>) => payload.update({ collection: 'orders', id: order.id, data, user: staff, overrideAccess: false })
    await expect(change({ paymentStatus: 'PAID' })).rejects.toThrow('only after SSLCommerz')
    await expect(change({ paymentStatus: 'FAILED' })).rejects.toThrow('changes by itself')
    await expect(change({ status: 'CONFIRMED' })).rejects.toThrow('not paid yet')
    await change({ reservationStatus: 'EXPIRED', reconciliation: 'PAID_TWICE', staffNotes: 'Called' })
    expect(await reload(order.id)).toMatchObject({ reservationStatus: 'HELD', reconciliation: 'NONE', staffNotes: 'Called' })
  })
})

describe('customer emails', () => {
  const finish = () => runSql({ payload } as never, sql`UPDATE order_emails SET status = 'SENT' WHERE status <> 'SENT'`)
  it('are sent once for each step, with the real state of the order', async () => {
    await finish()
    const send = vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
    await payload.updateGlobal({ slug: 'site-settings', data: { title: 'x', description: 'x', contact: { phone: '01999999999' } } })
    const { order } = await buy('COD')
    const move = (data: Partial<Order>) => payload.update({ collection: 'orders', id: order.id, data, user: staff, overrideAccess: false })
    await Promise.all([1, 2, 3, 4].map(() => deliverOrderEmails(payload)))
    expect(send).toHaveBeenCalledTimes(1)
    const first = send.mock.calls[0]![0] as { to: string; subject: string; html: string; text: string }
    expect(first).toMatchObject({ to: 'fan@example.test', subject: `We have your order ${order.orderNumber}` })
    for (const part of [first.html, first.text]) for (const fact of [order.orderNumber, '2 × Shirt', '৳ 500', '৳ 60', '৳ 560', 'Cash on delivery', '01999999999', order.publicToken, 'রিমা']) expect(part).toContain(fact)
    expect(first.html).not.toContain('<b>')
    expect(first.html).toContain('Noto Sans Bengali')

    await move({ status: 'CONFIRMED' })
    await move({ staffNotes: 'Nothing new for the customer' })
    await move({ status: 'SHIPPED' })
    await move({ status: 'DELIVERED', paymentStatus: 'PAID' })
    await deliverOrderEmails(payload)
    await deliverOrderEmails(payload)
    expect((await mails(order.id)).map(({ kind, status }) => `${kind} ${status}`)).toEqual(['RECEIVED SENT', 'CONFIRMED SENT', 'SHIPPED SENT', 'DELIVERED SENT', 'PAID SENT'])
    expect(send).toHaveBeenCalledTimes(5)
    send.mockRestore()
  })
  it('never stop an order, and are tried again later', async () => {
    await finish()
    const send = vi.spyOn(payload, 'sendEmail').mockRejectedValue(new Error('Mailbox on fire'))
    const { order } = await buy('COD', 1)
    await deliverOrderEmails(payload)
    expect((await reload(order.id)).status).toBe('PENDING')
    expect((await mails(order.id))[0]).toMatchObject({ status: 'QUEUED', attempts: 1, problem: 'Mailbox on fire' })
    await deliverOrderEmails(payload) // not yet due
    expect(send).toHaveBeenCalledTimes(1)
    const now = () => runSql({ payload } as never, sql`UPDATE order_emails SET next_attempt_at = now() - interval '1 second' WHERE order_id = ${order.id}`)
    for (let i = 0; i < 4; i++) { await now(); await deliverOrderEmails(payload) }
    expect((await mails(order.id))[0]).toMatchObject({ status: 'FAILED', attempts: 5 })
    await now()
    await deliverOrderEmails(payload)
    expect(send).toHaveBeenCalledTimes(5)
    send.mockRestore()
  })
  it('say nothing wrong about unpaid, paid and cancelled orders', async () => {
    const { renderOrderEmail } = await import('@/services/order-email-template')
    const { order } = await buy('SSLCOMMERZ', 1)
    expect(renderOrderEmail('RECEIVED', order, {}).text).toContain('payment is still missing')
    expect(renderOrderEmail('RECEIVED', order, {}).text).toContain('Payment: Not paid yet')
    expect(renderOrderEmail('RECEIVED', order, {}).text).not.toContain('Questions?')
    expect(renderOrderEmail('CANCELLED', order, {}).text).toContain('do not have to pay')
    expect(renderOrderEmail('CANCELLED', { ...order, paymentStatus: 'PAID' }, {}).text).toContain('refund')
    expect(renderOrderEmail('PAID', { ...order, paymentStatus: 'PAID', reconciliation: 'PAID_NO_STOCK' }, {}).text).toContain('sold out since')
  })
})
