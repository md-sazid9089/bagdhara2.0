import type { Payload } from 'payload'

import { env, onlinePaymentsEnabled } from '@/lib/env'
import { runSql, sql, transaction } from '@/lib/db'
import type { Order } from '@/types/payload'

const base = env.SSLCOMMERZ_SANDBOX ? 'https://sandbox.sslcommerz.com' : 'https://securepay.sslcommerz.com'

/** Opens a hosted payment page for an order that is already stored. */
export async function startPayment(payload: Payload, order: Order): Promise<string> {
  if (!onlinePaymentsEnabled) throw new Error('SSLCommerz is not configured')
  const { docs } = await payload.find({ collection: 'payments', where: { order: { equals: order.id } }, limit: 1, depth: 0 })
  const payment = docs[0]
  if (!payment) throw new Error(`Order ${order.orderNumber} has no payment record`)
  const callback = `${env.NEXT_PUBLIC_SITE_URL}/api/site/payments/return?order=${order.publicToken}`
  const response = await fetch(`${base}/gwprocess/v4/api.php`, {
    method: 'POST',
    signal: AbortSignal.timeout(15_000),
    body: new URLSearchParams({
      store_id: env.SSLCOMMERZ_STORE_ID!, store_passwd: env.SSLCOMMERZ_STORE_PASSWORD!,
      total_amount: order.total.toFixed(2), currency: 'BDT', tran_id: payment.transactionId,
      success_url: callback, fail_url: callback, cancel_url: callback,
      ipn_url: `${env.NEXT_PUBLIC_SITE_URL}/api/site/payments/ipn`,
      cus_name: order.customer.name, cus_email: order.customer.email || 'not-provided@example.com', cus_phone: order.customer.phone,
      cus_add1: order.customer.address, cus_city: order.customer.city, cus_country: 'Bangladesh',
      shipping_method: 'Courier', ship_name: order.customer.name, ship_add1: order.customer.address, ship_city: order.customer.city, ship_postcode: '0000', ship_country: 'Bangladesh',
      num_of_item: String(order.items.length), product_name: order.items.map((item) => item.productName).join(', ').slice(0, 250),
      product_category: 'Merchandise', product_profile: 'physical-goods',
    }),
  })
  const result = (await response.json()) as { status?: string; GatewayPageURL?: string; failedreason?: string }
  if (result.status !== 'SUCCESS' || !result.GatewayPageURL) {
    throw new Error(`SSLCommerz refused the session: ${result.failedreason || response.status}`)
  }
  return result.GatewayPageURL
}

export type Validation = {
  status?: string; tran_id?: string; val_id?: string; amount?: string
  currency_type?: string; currency_amount?: string; bank_tran_id?: string; risk_level?: string
}

/** A payment counts only when the gateway itself confirms the ID, the amount and the currency. */
export const validationMatches = (result: Validation, transactionId: string, amount: number) =>
  (result.status === 'VALID' || result.status === 'VALIDATED') &&
  result.tran_id === transactionId &&
  result.currency_type === 'BDT' &&
  Math.abs(Number(result.currency_amount ?? result.amount) - amount) < 0.01 &&
  String(result.risk_level ?? '0') === '0'

/** Checks a callback with SSLCommerz and records it. Safe to call any number of times. */
export async function settlePayment(payload: Payload, callback: { transactionId: string; validationId?: string }) {
  if (!onlinePaymentsEnabled) return 'ignored' as const
  const find = async () => (await payload.find({ collection: 'payments', where: { transactionId: { equals: callback.transactionId } }, limit: 1, depth: 0 })).docs[0]
  const payment = await find()
  if (!payment || payment.method !== 'SSLCOMMERZ') return 'ignored' as const
  if (payment.status === 'PAID' || payment.status === 'REFUNDED') return 'already-settled' as const

  // Without a validation ID nothing is proven. An unverified "failed" callback must not change the order.
  if (!callback.validationId) return 'unverified' as const
  const query = new URLSearchParams({ val_id: callback.validationId, store_id: env.SSLCOMMERZ_STORE_ID!, store_passwd: env.SSLCOMMERZ_STORE_PASSWORD!, format: 'json' })
  const response = await fetch(`${base}/validator/api/validationserverAPI.php?${query}`, { signal: AbortSignal.timeout(15_000) })
  if (!response.ok) throw new Error(`SSLCommerz validation answered ${response.status}`)
  const result = (await response.json()) as Validation
  if (!validationMatches(result, payment.transactionId, payment.amount)) {
    payload.logger.warn({ transactionId: payment.transactionId, status: result.status }, 'Payment validation did not match')
    return 'unverified' as const
  }

  return transaction(payload, async (req) => {
    const [row] = await runSql(req, sql`SELECT status FROM payments WHERE id = ${payment.id} FOR UPDATE`)
    if (row?.status === 'PAID') return 'already-settled' as const
    await payload.update({
      collection: 'payments', id: payment.id, req,
      data: {
        status: 'PAID', verifiedAt: new Date().toISOString(), gatewayReference: result.bank_tran_id,
        gatewayResult: { status: result.status, val_id: result.val_id, amount: result.amount, currency: result.currency_type, risk_level: result.risk_level },
      },
    })
    req.context.paymentVerified = true
    await payload.update({ collection: 'orders', id: Number(payment.order), data: { paymentStatus: 'PAID' }, req, context: { paymentVerified: true } })
    return 'paid' as const
  })
}
