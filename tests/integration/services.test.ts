import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { notifyBand } from '@/services/notify'
import { placeOrder } from '@/services/orders'
import { settlePayment, startPayment } from '@/services/sslcommerz'

// Runs before the imports above, so the services see a configured shop and mailbox. No request leaves this machine.
vi.hoisted(() => {
  Object.assign(process.env, { SSLCOMMERZ_ENABLED: 'true', SSLCOMMERZ_STORE_ID: 'test', SSLCOMMERZ_STORE_PASSWORD: 'test', RESEND_API_KEY: 'test', EMAIL_FROM_ADDRESS: 'band@example.test' })
})

const answers: Record<string, unknown> = {}
const sent: { url: string; body: string }[] = []
let payload: Payload
let variantId: number

beforeAll(async () => {
  vi.stubGlobal('fetch', async (input: string | URL, init?: RequestInit) => {
    const url = String(input)
    sent.push({ url, body: String(init?.body ?? '') })
    const key = Object.keys(answers).find((part) => url.includes(part))
    if (!key) throw new Error(`Unexpected request to ${url}`)
    return answers[key] instanceof Error ? Response.json({ message: 'down', name: 'x', statusCode: 500 }, { status: 500 }) : Response.json(answers[key])
  })
  payload = await getPayload({ config })
  await payload.updateGlobal({ slug: 'shop-settings', data: { checkoutOpen: true, deliveryInside: 60, deliveryOutside: 120 } })
  const product = await payload.create({ collection: 'products', data: { name: 'Paid online', price: 250, category: 'Test', text: 'x', artwork: 'tee', _status: 'published' } })
  variantId = (await payload.create({ collection: 'product-variants', data: { product: product.id, sku: 'ONLINE-1', stock: 50 } })).id
})
beforeEach(() => { sent.length = 0 })
afterAll(() => payload?.destroy())

describe('online payment', () => {
  const order = async () => {
    const { order: saved } = await placeOrder(payload, {
      submissionKey: crypto.randomUUID(), paymentMethod: 'SSLCOMMERZ', items: [{ variantId, quantity: 1 }], expectedTotal: 310,
      customer: { name: 'Fan', phone: '01712345678', email: 'fan@example.test', address: 'Road 1', city: 'Chattogram', zone: 'inside' },
    })
    const payment = (await payload.find({ collection: 'payments', where: { order: { equals: saved.id } } })).docs[0]!
    const status = async () => (await payload.findByID({ collection: 'orders', id: saved.id })).paymentStatus
    return { saved, transactionId: payment.transactionId, status }
  }
  const valid = (transactionId: string) => ({ status: 'VALID', tran_id: transactionId, currency_type: 'BDT', currency_amount: '310.00', risk_level: '0' })

  it('sends the server-side total to the gateway', async () => {
    answers['gwprocess'] = { status: 'SUCCESS', GatewayPageURL: 'https://sandbox.sslcommerz.com/pay' }
    const { saved } = await order()
    expect(await startPayment(payload, saved)).toBe('https://sandbox.sslcommerz.com/pay')
    expect(new URLSearchParams(sent[0]!.body).get('total_amount')).toBe('310.00')
  })
  it('stays unpaid without proof, or when the proof is for something else', async () => {
    const { transactionId, status } = await order()
    expect(await settlePayment(payload, { transactionId })).toBe('unverified')
    for (const change of [{ status: 'INVALID_TRANSACTION' }, { currency_amount: '1.00' }, { tran_id: 'other' }]) {
      answers['validator'] = { ...valid(transactionId), ...change }
      expect(await settlePayment(payload, { transactionId, validationId: 'v' })).toBe('unverified')
    }
    expect(await status()).toBe('PENDING')
  })
  it('settles once, however often the gateway calls', async () => {
    const { saved, transactionId, status } = await order()
    await expect(payload.update({ collection: 'orders', id: saved.id, data: { paymentStatus: 'PAID' } })).rejects.toThrow('only after SSLCommerz')
    answers['validator'] = valid(transactionId)
    const results = await Promise.all([1, 2, 3].map(() => settlePayment(payload, { transactionId, validationId: 'v' })))
    expect(results.filter((result) => result === 'paid')).toHaveLength(1)
    expect(await status()).toBe('PAID')
  })
})

describe('email', () => {
  it('sends escaped text, and reports a failure instead of throwing', async () => {
    await payload.updateGlobal({ slug: 'site-settings', data: { title: 'x', description: 'x', notificationEmail: 'band@example.test' } })
    answers['resend.com'] = { id: '1' }
    expect(await notifyBand(payload, 'New booking', [['Name', '<b>x</b>']])).toBe('SENT')
    expect(JSON.parse(sent[0]!.body).html).not.toContain('<b>')
    answers['resend.com'] = new Error('down')
    expect(await notifyBand(payload, 'New booking', [['Name', 'x']])).toBe('FAILED')
  })
})
