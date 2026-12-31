import { problem, readJson } from '@/lib/http'
import { cms } from '@/services/payload'
import { withinLimit } from '@/services/rate-limit'
import { subscribeSchema } from '@/services/schemas'

export async function POST(request: Request) {
  const parsed = await readJson(request, subscribeSchema, 2_000)
  if ('response' in parsed) return parsed.response
  if (parsed.data.website) return problem('This could not be saved.', 400)
  const payload = await cms()
  if (!(await withinLimit(payload, request.headers, 'subscribe', 10, 3600))) return problem('Too many attempts. Try again in an hour.', 429)
  const { email } = parsed.data
  const find = () => payload.find({ collection: 'subscribers', where: { email: { equals: email } }, limit: 1 })
  // The answer is the same whether or not the address was already listed.
  if (!(await find()).docs.length) {
    try {
      await payload.create({ collection: 'subscribers', data: { email, status: 'SUBSCRIBED', consentAt: new Date().toISOString() } })
    } catch (error) {
      if (!(await find()).docs.length) {
        payload.logger.error({ err: error }, 'Subscription failed')
        return problem('This could not be saved. Please try again.', 500)
      }
    }
  }
  return Response.json({ ok: true })
}
