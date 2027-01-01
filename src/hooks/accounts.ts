import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionBeforeChangeHook, CollectionBeforeDeleteHook } from 'payload'

import { runSql, sql } from '@/lib/db'
import { audit, endSessions, requireRecentConfirmation } from '@/services/mfa'

const SENSITIVE = ['email', 'role'] as const
const actorOf = (user: unknown) => (user as { email?: string } | null)?.email ?? 'Server command'

/** A new account, role, email address or password needs a fresh code. A stolen open session is not enough. */
export const guardAccountChange: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req, context }) => {
  const changed = SENSITIVE.some((field) => data[field] !== undefined && data[field] !== originalDoc?.[field])
  context.passwordChanged = operation === 'update' && Boolean(data.password)
  if (operation === 'create' || changed || data.password) await requireRecentConfirmation(req)
  return data
}
export const guardAccountDeletion: CollectionBeforeDeleteHook = ({ req }) => requireRecentConfirmation(req)

/** Removes the two-step records with the account, before the database would only empty the link. */
export const forgetAccount: CollectionBeforeDeleteHook = async ({ id, req }) => {
  await runSql(req, sql`DELETE FROM mfa_credentials WHERE user_id = ${Number(id)}`)
  await runSql(req, sql`DELETE FROM mfa_sessions WHERE user_id = ${Number(id)}`)
}

export const auditAccount: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req, context }) => {
  const actor = actorOf(req.user)
  if (operation === 'create') {
    await audit(req, 'ACCOUNT_CREATED', doc.email, actor, doc.role)
    return doc
  }
  if (doc.role !== previousDoc.role) await audit(req, 'ROLE_CHANGED', doc.email, actor, `${previousDoc.role} to ${doc.role}`)
  if (doc.email !== previousDoc.email) await audit(req, 'EMAIL_CHANGED', doc.email, actor, `Was ${previousDoc.email}`)
  if (context.passwordChanged) {
    await audit(req, 'PASSWORD_CHANGED', doc.email, actor)
    // Whoever knew the old password is signed out. The person who changes their own stays.
    await endSessions(req, doc.id, req.user?.id === doc.id ? (req.user as { _sid?: string })._sid : '')
  }
  return doc
}
export const auditDeletion: CollectionAfterDeleteHook = async ({ doc, req }) => {
  await audit(req, 'ACCOUNT_DELETED', doc.email, actorOf(req.user))
  return doc
}
