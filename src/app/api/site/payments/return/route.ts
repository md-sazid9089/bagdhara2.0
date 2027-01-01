import { after } from 'next/server'

import { env } from '@/lib/env'
import { deliverOrderEmails } from '@/services/order-emails'
import { cms } from '@/services/payload'
import { recordReturn, settlePayment } from '@/services/payments'

/** The customer's browser comes back here from the payment page. */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get('order') ?? ''
  const safe = /^[\w-]{36}$/.test(token)
  const form = await request.formData().catch(() => null)
  const [transactionId, validationId, status] = ['tran_id', 'val_id', 'status'].map((name) => form?.get(name))
  if (typeof transactionId === 'string') {
    const payload = await cms()
    try {
      if (typeof validationId === 'string' && validationId) {
        if ((await settlePayment(payload, { transactionId, validationId })) === 'paid') after(() => deliverOrderEmails(payload))
      } else if (safe && typeof status === 'string') await recordReturn(payload, token, transactionId, status)
    } catch (error) {
      payload.logger.error({ err: error }, 'Payment return failed')
    }
  }
  return Response.redirect(`${env.NEXT_PUBLIC_SITE_URL}${safe ? `/order/${token}` : '/'}`, 303)
}
