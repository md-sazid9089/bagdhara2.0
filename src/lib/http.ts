import type { z } from 'zod'

import { env } from './env'
import { fieldErrors } from '@/services/schemas'

export const problem = (message: string, status: number, errors?: Record<string, string>) =>
  Response.json({ message, errors }, { status, headers: { 'Cache-Control': 'no-store' } })

/** Reads a small JSON body sent by our own pages. */
export async function readJson<T extends z.ZodType>(request: Request, schema: T, limit = 20_000): Promise<{ data: z.infer<T> } | { response: Response }> {
  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(env.NEXT_PUBLIC_SITE_URL).origin && origin !== new URL(request.url).origin) {
    return { response: problem('This request came from another site.', 403) }
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) return { response: problem('Send JSON.', 415) }
  const raw = await request.text()
  if (raw.length > limit) return { response: problem('This request is too large.', 413) }
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return { response: problem('Send valid JSON.', 400) }
  }
  const result = schema.safeParse(body)
  if (!result.success) return { response: problem('Check the marked fields.', 422, fieldErrors(result.error)) }
  return { data: result.data }
}
