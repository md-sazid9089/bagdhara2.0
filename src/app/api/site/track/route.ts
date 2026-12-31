import { problem, readJson } from '@/lib/http'
import { recordEvent } from '@/services/analytics'
import { cms } from '@/services/payload'
import { withinLimit } from '@/services/rate-limit'
import { trackSchema } from '@/services/schemas'

export async function POST(request: Request) {
  const parsed = await readJson(request, trackSchema, 1_000)
  if ('response' in parsed) return parsed.response
  const payload = await cms()
  if (!(await withinLimit(payload, request.headers, 'track', 600, 600))) return problem('Too many events.', 429)
  await recordEvent(payload, parsed.data)
  return new Response(null, { status: 204 })
}
