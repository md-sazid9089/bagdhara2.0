import { APIError, type Payload, type PayloadRequest } from 'payload'
import { renderSVG } from 'uqr'

import { ROLES, type Role } from '@/access'
import type { AuditEvent } from '@/lib/constants'
import { runSql, sql, transaction } from '@/lib/db'
import type { User } from '@/types/payload'

import { hashRecoveryCode, matchingStep, newRecoveryCodes, newSecret, seal, setupLink, unseal } from './mfa-crypto'

/** These roles reach customer data, money or other accounts. Content editors may turn two-step sign-in on. */
const REQUIRED: readonly Role[] = ['OWNER', 'MANAGER', 'SHOP_MANAGER']
export const mfaRequired = (role: string) => REQUIRED.includes(role as Role) || !ROLES.includes(role as Role)

const MAX_FAILURES = 5
const LOCK_MINUTES = 15
/** A sensitive change needs a code, or a new sign-in, that is not older than this. */
const RECENT_MINUTES = 10

/** `enrol`: an authenticator must be set up first. `challenge`: a code is needed. Neither counts as signed in. */
export type MfaState = 'ok' | 'enrol' | 'challenge'
export type StaffSession = { user: User & { _sid?: string }; sid: string; state: MfaState; enabled: boolean; recent: boolean; codesLeft: number }
type Credential = { secret: string | null; pending_secret: string | null; enabled_at: string | null; recovery_codes: string[] | null; last_step: string | null; failures: string | null; locked_until: string | null }

export const refusal = (message: string, status = 400) => new APIError(message, status, undefined, true)
const isRecent = (value: unknown) => Boolean(value) && Date.now() - new Date(String(value)).getTime() < RECENT_MINUTES * 60_000

export async function audit(req: Pick<PayloadRequest, 'payload' | 'transactionID'>, event: AuditEvent, account: string, actor: string, detail?: string) {
  await runSql(req, sql`INSERT INTO audit_log (event, account, actor, detail, created_at, updated_at) VALUES (${event}, ${account}, ${actor}, ${detail ?? null}, now(), now())`)
}

/** What the second step still asks of a session whose password was right. */
export async function describeSession(payload: Payload, user: User & { _sid?: string }): Promise<StaffSession> {
  const sid = user._sid ?? ''
  const [row] = await runSql({ payload } as never, sql`
    SELECT c.enabled_at, c.recovery_codes, s.confirmed_at FROM (SELECT 1) AS one
    LEFT JOIN mfa_credentials c ON c.user_id = ${user.id}
    LEFT JOIN mfa_sessions s ON s.sid = ${sid} AND s.user_id = ${user.id}`)
  const enabled = Boolean(row?.enabled_at)
  const state: MfaState = enabled ? (row?.confirmed_at ? 'ok' : 'challenge') : mfaRequired(user.role) ? 'enrol' : 'ok'
  const signedInAt = user.sessions?.find((session) => session.id === sid)?.createdAt
  return { user, sid, state, enabled, recent: isRecent(enabled ? row?.confirmed_at : signedInAt), codesLeft: ((row?.recovery_codes as string[] | null) ?? []).length }
}

const GATE = Symbol.for('bagdhara.mfa-gate')
type Gated = { [GATE]?: Payload['authStrategies'][number]['authenticate'] }
const jwtStrategy = (payload: Payload) => payload.authStrategies.find(({ name }) => name === 'local-jwt') as (Payload['authStrategies'][number] & Gated) | undefined

/**
 * Puts the second step in front of everything. Pages, the REST API, server functions and uploads all ask the same
 * strategy who the user is, and it now answers "nobody" until the second step is done.
 */
export function guardSignIn(payload: Payload) {
  const strategy = jwtStrategy(payload)
  // A Payload update that renames the strategy must stop the server instead of switching the second step off.
  if (!strategy) throw new Error('Two-step sign-in cannot start: Payload has no "local-jwt" strategy.')
  if (strategy[GATE]) return
  const original = strategy.authenticate
  strategy[GATE] = original
  strategy.authenticate = async (args) => {
    const result = await original(args)
    if (!result.user) return result
    const { state } = await describeSession(payload, result.user as never)
    return state === 'ok' ? result : { ...result, user: null }
  }
}

/** The session behind a request, also while the second step is missing. Use it only for the two-step pages. */
export async function staffSession(payload: Payload, headers: Headers): Promise<StaffSession | null> {
  const authenticate = jwtStrategy(payload)?.[GATE]
  const { user } = (await authenticate?.({ headers, payload, strategyName: 'local-jwt' } as never)) ?? { user: null }
  return user ? describeSession(payload, user as never) : null
}

async function lockCredential(req: PayloadRequest, userId: number): Promise<Credential | undefined> {
  const [row] = await runSql(req, sql`SELECT secret, pending_secret, enabled_at, recovery_codes, last_step, failures, locked_until FROM mfa_credentials WHERE user_id = ${userId} FOR UPDATE`)
  return row as Credential | undefined
}

/** Creates a secret that does nothing until `enable` sees a correct code from it. */
export async function startSetup(payload: Payload, { user, recent }: StaffSession) {
  if (!recent) throw refusal('Confirm that it is you first.', 403)
  const secret = newSecret()
  await runSql({ payload } as never, sql`
    INSERT INTO mfa_credentials (user_id, pending_secret, failures, created_at, updated_at) VALUES (${user.id}, ${seal(secret, user.id)}, 0, now(), now())
    ON CONFLICT (user_id) DO UPDATE SET pending_secret = excluded.pending_secret, updated_at = now()`)
  return { key: secret.match(/.{1,4}/g)!.join(' '), qr: `data:image/svg+xml;base64,${Buffer.from(renderSVG(setupLink(secret, user.email), { border: 2 })).toString('base64')}` }
}

type Outcome = { ok: true; recovery?: number } | { ok: false; message: string; status: number }

/** Checks a code under a row lock, so that parallel guesses are counted and one code cannot be used twice. */
async function check(req: PayloadRequest, user: User, code: string, which: 'secret' | 'pending_secret'): Promise<Outcome> {
  const row = await lockCredential(req, user.id)
  const sealed = row?.[which]
  if (!row || !sealed) return { ok: false, message: 'Start the setup again.', status: 409 }
  if (row.locked_until && new Date(row.locked_until) > new Date()) return { ok: false, message: `Too many wrong codes. Try again in ${LOCK_MINUTES} minutes.`, status: 429 }

  const typed = code.replace(/\s/g, '')
  const secret = unseal(sealed, user.id)
  const step = secret ? matchingStep(secret, typed) : null
  if (step !== null && (which === 'pending_secret' || step > Number(row.last_step ?? 0))) {
    await runSql(req, sql`UPDATE mfa_credentials SET last_step = ${step}, failures = 0, locked_until = NULL, updated_at = now() WHERE user_id = ${user.id}`)
    return { ok: true }
  }
  if (which === 'secret' && row.recovery_codes) {
    const left = row.recovery_codes.filter((hash) => hash !== hashRecoveryCode(typed, user.id))
    if (left.length < row.recovery_codes.length) {
      await runSql(req, sql`UPDATE mfa_credentials SET recovery_codes = ${JSON.stringify(left)}::jsonb, failures = 0, locked_until = NULL, updated_at = now() WHERE user_id = ${user.id}`)
      await audit(req, 'RECOVERY_CODE_USED', user.email, user.email, `${left.length} left`)
      return { ok: true, recovery: left.length }
    }
  }
  const failures = Number(row.failures ?? 0) + 1
  const lock = failures >= MAX_FAILURES
  await runSql(req, sql`UPDATE mfa_credentials SET failures = ${lock ? 0 : failures}, locked_until = CASE WHEN ${lock} THEN now() + ${LOCK_MINUTES} * interval '1 minute' END, updated_at = now() WHERE user_id = ${user.id}`)
  if (lock) await audit(req, 'MFA_LOCKED', user.email, user.email, `${MAX_FAILURES} wrong codes`)
  if (!secret) {
    req.payload.logger.error('An authenticator secret cannot be decrypted. Has MFA_ENCRYPTION_KEY or PAYLOAD_SECRET changed?')
    return { ok: false, message: 'The server cannot read this authenticator any more. Use a recovery code, or ask an owner to reset your two-step sign-in.', status: 409 }
  }
  return { ok: false, message: 'This code is not right, or it was used before. Wait for the next one and try again.', status: 422 }
}

const confirmSession = (req: PayloadRequest, sid: string, userId: number) => runSql(req, sql`
  INSERT INTO mfa_sessions (sid, user_id, confirmed_at, created_at, updated_at) VALUES (${sid}, ${userId}, now(), now(), now())
  ON CONFLICT (sid) DO UPDATE SET confirmed_at = now(), updated_at = now()`)

/** Signs an account out everywhere, except for the session that made the change. */
export async function endSessions(req: Pick<PayloadRequest, 'payload' | 'transactionID'>, userId: number, keep = '') {
  await runSql(req, sql`DELETE FROM users_sessions WHERE _parent_id = ${userId} AND id <> ${keep}`)
  await runSql(req, sql`DELETE FROM mfa_sessions WHERE user_id = ${userId} AND sid <> ${keep}`)
}

export async function endSession(req: Pick<PayloadRequest, 'payload' | 'transactionID'>, userId: number, sid: string) {
  await runSql(req, sql`DELETE FROM users_sessions WHERE _parent_id = ${userId} AND id = ${sid}`)
  await runSql(req, sql`DELETE FROM mfa_sessions WHERE sid = ${sid}`)
}

const answer = (outcome: Outcome) => {
  if (!outcome.ok) throw refusal(outcome.message, outcome.status)
  return outcome
}
const storeCodes = async (req: PayloadRequest, userId: number) => {
  const codes = newRecoveryCodes()
  await runSql(req, sql`UPDATE mfa_credentials SET recovery_codes = ${JSON.stringify(codes.map((code) => hashRecoveryCode(code, userId)))}::jsonb, updated_at = now() WHERE user_id = ${userId}`)
  return codes
}

/** Turns the waiting authenticator on. This is the only moment when the recovery codes are readable. */
export async function enable(payload: Payload, { user, sid, enabled, recent }: StaffSession, code: string) {
  if (!recent) throw refusal('Confirm that it is you first.', 403)
  let codes: string[] = []
  answer(await transaction(payload, async (req) => {
    const outcome = await check(req, user, code, 'pending_secret')
    if (!outcome.ok) return outcome
    await runSql(req, sql`UPDATE mfa_credentials SET secret = pending_secret, pending_secret = NULL, enabled_at = now() WHERE user_id = ${user.id}`)
    codes = await storeCodes(req, user.id)
    await endSessions(req, user.id, sid)
    await confirmSession(req, sid, user.id)
    await audit(req, enabled ? 'MFA_REPLACED' : 'MFA_ENABLED', user.email, user.email)
    return outcome
  }))
  return codes
}

/** Passes the second step with a code from the app or a recovery code. Also used to confirm a sensitive change. */
export const verify = async (payload: Payload, { user, sid }: StaffSession, code: string) =>
  answer(await transaction(payload, async (req) => {
    const outcome = await check(req, user, code, 'secret')
    if (outcome.ok) await confirmSession(req, sid, user.id)
    return outcome
  }))

const needRecent = (session: StaffSession) => {
  if (session.state !== 'ok' || !session.enabled || !session.recent) throw refusal('Confirm with a code first.', 403)
}
export async function renewRecoveryCodes(payload: Payload, session: StaffSession) {
  needRecent(session)
  return transaction(payload, async (req) => {
    await lockCredential(req, session.user.id)
    await audit(req, 'RECOVERY_CODES_RENEWED', session.user.email, session.user.email)
    return storeCodes(req, session.user.id)
  })
}
export async function disable(payload: Payload, session: StaffSession) {
  needRecent(session)
  if (mfaRequired(session.user.role)) throw refusal('Your role needs two-step sign-in. You can move it to another phone instead.', 403)
  await transaction(payload, async (req) => {
    await runSql(req, sql`DELETE FROM mfa_credentials WHERE user_id = ${session.user.id}`)
    await endSessions(req, session.user.id, session.sid)
    await audit(req, 'MFA_DISABLED', session.user.email, session.user.email)
  })
}

/** For a lost phone. The person signs in with the password again and sets up a new authenticator. */
export async function resetAccount(payload: Payload, account: User, actor: string) {
  await transaction(payload, async (req) => {
    await runSql(req, sql`DELETE FROM mfa_credentials WHERE user_id = ${account.id}`)
    await endSessions(req, account.id)
    await audit(req, 'MFA_RESET', account.email, actor)
  })
}

/** Stops a sensitive change that arrives over the network without a fresh confirmation. */
export async function requireRecentConfirmation(req: PayloadRequest) {
  if (req.payloadAPI === 'local') return
  const user = req.user as (User & { _sid?: string }) | null
  if (user && (await describeSession(req.payload, user)).recent) return
  throw refusal('Confirm that it is you first: open "Two-step sign-in" in the menu, enter a code, then save again. This lasts 10 minutes.', 403)
}
