import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { ServerProps } from 'payload'

import { staffSession } from '@/services/mfa'

/** Shown above the password form. It sends people whose password was right on to the second step. */
export async function SecondStep({ payload, searchParams }: ServerProps & { searchParams?: Record<string, string | string[]> }) {
  const session = await staffSession(payload, await headers())
  if (!session || session.state === 'ok') return null
  const next = searchParams?.redirect
  redirect(`/admin/two-step${typeof next === 'string' ? `?redirect=${encodeURIComponent(next)}` : ''}`)
}
