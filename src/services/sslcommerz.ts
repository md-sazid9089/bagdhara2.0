import { env } from '@/lib/env'
import type { Order } from '@/types/payload'

const base = env.SSLCOMMERZ_LOCAL_URL ?? (env.SSLCOMMERZ_SANDBOX ? 'https://sandbox.sslcommerz.com' : 'https://securepay.sslcommerz.com')
const credentials = () => ({ store_id: env.SSLCOMMERZ_STORE_ID!, store_passwd: env.SSLCOMMERZ_STORE_PASSWORD! })
const TIMEOUT = 15_000

/** Opens a hosted payment page and returns its address. */
export async function createSession(order: Order, transactionId: string): Promise<string> {
  const callback = `${env.NEXT_PUBLIC_SITE_URL}/api/site/payments/return?order=${order.publicToken}`
  const response = await fetch(`${base}/gwprocess/v4/api.php`, {
    method: 'POST',
    signal: AbortSignal.timeout(TIMEOUT),
    body: new URLSearchParams({
      ...credentials(),
      total_amount: order.total.toFixed(2), currency: 'BDT', tran_id: transactionId,
      success_url: callback, fail_url: callback, cancel_url: callback,
      ipn_url: `${env.NEXT_PUBLIC_SITE_URL}/api/site/payments/ipn`,
      cus_name: order.customer.name, cus_email: order.customer.email ?? '', cus_phone: order.customer.phone,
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

async function ask<T>(path: string, query: Record<string, string>): Promise<T> {
  const response = await fetch(`${base}/validator/api/${path}?${new URLSearchParams({ ...query, ...credentials(), format: 'json' })}`, { signal: AbortSignal.timeout(TIMEOUT) })
  if (!response.ok) throw new Error(`SSLCommerz answered ${response.status}`)
  return (await response.json()) as T
}
export const validate = (validationId: string) => ask<Validation>('validationserverAPI.php', { val_id: validationId })

/** Looks for a successful payment when its notice never arrived. Returns the ID that `validate` needs. */
export async function findValidationId(transactionId: string): Promise<string | null> {
  const { element } = await ask<{ element?: Validation[] }>('merchantTransIDvalidationAPI.php', { tran_id: transactionId })
  const paid = Array.isArray(element) ? element.find(({ status }) => status === 'VALID' || status === 'VALIDATED') : undefined
  return paid?.val_id ?? null
}
