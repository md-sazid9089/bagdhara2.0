import { z } from 'zod'

import { problem, readJson } from '@/lib/http'
import { OrderProblem } from '@/services/order-problem'
import { cms } from '@/services/payload'
import { retryPayment } from '@/services/payments'
import { withinLimit } from '@/services/rate-limit'

/** Pays for an order that is already stored. The random token in the address is the proof of ownership. */
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const body = await readJson(request, z.object({}))
  if ('response' in body) return body.response
  if (!z.uuid().safeParse(token).success) return problem('This order does not exist.', 404)
  const payload = await cms()
  try {
    if (!(await withinLimit(payload, request.headers, 'pay', 20, 3600))) return problem('Too many attempts. Try again in an hour.', 429)
    const result = await retryPayment(payload, token)
    return Response.json({ url: 'url' in result ? result.url : `/order/${token}` }, { status: 201 })
  } catch (error) {
    if (error instanceof OrderProblem) return problem(error.message, error.status)
    payload.logger.error({ err: error }, 'Payment retry failed')
    return problem('The payment page did not open. Your order is safe. Try again in a minute.', 502)
  }
}
