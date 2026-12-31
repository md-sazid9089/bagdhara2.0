import { env } from '@/lib/env'
import { cms } from '@/services/payload'
import { settlePayment } from '@/services/sslcommerz'

/** The customer's browser comes back here from the payment page. */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get('order') ?? ''
  const form = await request.formData().catch(() => null)
  const transactionId = form?.get('tran_id')
  const validationId = form?.get('val_id')
  if (typeof transactionId === 'string' && typeof validationId === 'string') {
    const payload = await cms()
    await settlePayment(payload, { transactionId, validationId }).catch((error) =>
      payload.logger.error({ err: error }, 'Payment return failed'),
    )
  }
  const safe = /^[\w-]{36}$/.test(token) ? `/order/${token}` : '/'
  return Response.redirect(`${env.NEXT_PUBLIC_SITE_URL}${safe}`, 303)
}
