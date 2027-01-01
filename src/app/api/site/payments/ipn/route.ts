import { after } from 'next/server'

import { problem } from '@/lib/http'
import { deliverOrderEmails } from '@/services/order-emails'
import { cms } from '@/services/payload'
import { settlePayment } from '@/services/payments'

/** Server-to-server notice from SSLCommerz. Its content is only a hint until the gateway confirms it. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null)
  const transactionId = form?.get('tran_id')
  const validationId = form?.get('val_id')
  if (typeof transactionId !== 'string') return problem('Missing transaction.', 400)
  const payload = await cms()
  try {
    const result = await settlePayment(payload, { transactionId, validationId: typeof validationId === 'string' ? validationId : undefined })
    if (result === 'paid') after(() => deliverOrderEmails(payload))
    return Response.json({ result })
  } catch (error) {
    payload.logger.error({ err: error }, 'Payment notice failed')
    return problem('Try again.', 503)
  }
}
