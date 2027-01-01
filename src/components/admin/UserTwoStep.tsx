import type { UIFieldServerProps } from 'payload'

import { hasArea } from '@/access'
import { runSql, sql } from '@/lib/db'
import { mfaRequired } from '@/services/mfa'

import { ResetTwoStep } from './ResetTwoStep'

/** Shows an owner whether a staff account is protected, and resets it after a lost phone. */
export async function UserTwoStep({ data, req }: UIFieldServerProps) {
  const id = Number(data?.id)
  if (!id || !hasArea(req.user, 'owner')) return null
  const [row] = await runSql({ payload: req.payload } as never, sql`SELECT enabled_at FROM mfa_credentials WHERE user_id = ${id}`)
  const on = Boolean(row?.enabled_at)
  return (
    <div className={`bd-notice${on ? ' ok' : ''}`}>
      <p>{on ? 'Two-step sign-in is on.' : mfaRequired(String(data.role)) ? 'Two-step sign-in is not set up yet. This person has to do it at the next sign-in.' : 'Two-step sign-in is off. This role may use it but does not have to.'}</p>
      {on && id !== req.user?.id && <ResetTwoStep id={id} />}
    </div>
  )
}
