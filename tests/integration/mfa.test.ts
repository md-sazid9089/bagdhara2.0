import config from '@payload-config'
import { TOTP } from 'otpauth'
import { getPayload, handleEndpoints, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import type { Role } from '@/access'
import { runSql, sql } from '@/lib/db'
import { resetAccount } from '@/services/mfa'
import { hashRecoveryCode, matchingStep, seal, unseal } from '@/services/mfa-crypto'
import type { User } from '@/types/payload'

vi.hoisted(() => { process.env.DATABASE_URL += '_mfa' })

const PASSWORD = 'integration-pass'
let payload: Payload
const users = {} as Record<Role, User>

/** Real requests through Payload's own REST handler, as a browser sends them. */
async function call(path: string, { method = 'POST', token, body, cookie = true }: { method?: string; token?: string; body?: object; cookie?: boolean } = {}) {
  const headers = new Headers({ Origin: 'http://localhost:3000', 'Content-Type': 'application/json' })
  if (token) headers.set(cookie ? 'Cookie' : 'Authorization', cookie ? `payload-token=${token}` : `Bearer ${token}`)
  const response = await handleEndpoints({ config, request: new Request(`http://localhost:3000/api${path}`, { method, headers, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) }) })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- answers of many endpoints, checked by the expectations
  return { status: response.status, body: (await response.json()) as Record<string, any> }
}
const signIn = async (role: Role, password = PASSWORD) => (await call('/users/login', { body: { email: users[role].email, password } })).body.token as string
const me = async (token: string, cookie = true) => (await call('/users/me', { method: 'GET', token, cookie })).body.user?.email ?? null
/** The server accepts one step earlier and later, and each step only once. */
const code = (key: string, step = 0) => new TOTP({ secret: key.replaceAll(' ', '') }).generate({ timestamp: Date.now() + step * 30_000 })
const forgetSteps = () => runSql({ payload } as never, sql`UPDATE mfa_credentials SET last_step = 0, failures = 0, locked_until = NULL`)
const events = async (account: string) => (await payload.find({ collection: 'audit-log', where: { account: { equals: account } }, sort: 'id', pagination: false })).docs.map(({ event }) => event)
const age = (email: string) => runSql({ payload } as never, sql`UPDATE mfa_sessions SET confirmed_at = now() - interval '1 hour' WHERE user_id = (SELECT id FROM users WHERE email = ${email})`)

async function enrol(role: Role) {
  const token = await signIn(role)
  const { body: setup } = await call('/users/mfa/start', { token })
  const { body } = await call('/users/mfa/enable', { token, body: { code: code(setup.key) } })
  await forgetSteps()
  return { token, key: setup.key as string, codes: body.codes as string[] }
}

beforeAll(async () => {
  payload = await getPayload({ config })
  for (const role of ['OWNER', 'MANAGER', 'CONTENT_EDITOR', 'SHOP_MANAGER'] as const) {
    users[role] = await payload.create({ collection: 'users', data: { name: role, email: `${role.toLowerCase()}@example.test`, password: PASSWORD, role } })
  }
})
afterAll(() => payload?.destroy())

it('seals secrets for one account and notices changes', () => {
  const sealed = seal('SECRET', 1)
  expect(sealed).not.toContain('SECRET')
  expect(unseal(sealed, 1)).toBe('SECRET')
  expect(unseal(sealed, 2)).toBeNull()
  expect(unseal(`${sealed.slice(0, -2)}AA`, 1)).toBeNull()
  expect(matchingStep('JBSWY3DPEHPK3PXP', '12345')).toBeNull()
})

describe('before the second step', () => {
  it('a password opens nothing, by cookie or by bearer token', async () => {
    for (const role of ['OWNER', 'MANAGER', 'SHOP_MANAGER'] as const) {
      const token = await signIn(role)
      expect(token).toBeTruthy()
      for (const cookie of [true, false]) {
        expect(await me(token, cookie)).toBeNull()
        for (const path of ['/users', '/orders', '/booking-requests', '/audit-log', '/mfa-credentials']) expect((await call(path, { method: 'GET', token, cookie })).status).toBe(403)
        expect((await call('/users/refresh-token', { token, cookie })).status).toBeGreaterThanOrEqual(400)
        expect((await call(`/products`, { token, cookie, body: { name: 'x' } })).status).toBe(403)
      }
    }
  })
  it('content editors may work without it', async () => {
    expect(await me(await signIn('CONTENT_EDITOR'))).toBe('content_editor@example.test')
  })
  it('a password reset does not go around it', async () => {
    const reset = await payload.forgotPassword({ collection: 'users', data: { email: users.SHOP_MANAGER.email }, disableEmail: true })
    const { body } = await call('/users/reset-password', { body: { token: reset, password: PASSWORD } })
    expect(body.token).toBeTruthy()
    expect(await me(body.token)).toBeNull()
  })
  it('the two-step addresses need the password, and refuse other sites', async () => {
    for (const path of ['start', 'enable', 'verify', 'recovery-codes', 'disable', 'leave']) expect((await call(`/users/mfa/${path}`)).status).toBe(401)
    const headers = { Origin: 'https://evil.example', Cookie: `payload-token=${await signIn('OWNER')}`, 'Content-Type': 'application/json' }
    expect((await handleEndpoints({ config, request: new Request('http://localhost:3000/api/users/mfa/start', { method: 'POST', headers, body: '{}' }) })).status).toBe(401)
  })
})

describe('setting it up', () => {
  it('turns on only after a right code, ends the other sessions and stores no readable secret', async () => {
    const other = await signIn('OWNER')
    const token = await signIn('OWNER')
    const { body: setup } = await call('/users/mfa/start', { token })
    expect(setup.qr).toMatch(/^data:image\/svg\+xml;base64,/)
    const wrong = code(setup.key) === '000000' ? '000001' : '000000'
    expect((await call('/users/mfa/enable', { token, body: { code: wrong } })).status).toBe(422)
    expect(await me(token)).toBeNull()

    const { body } = await call('/users/mfa/enable', { token, body: { code: code(setup.key) } })
    expect(body.codes).toHaveLength(10)
    expect(new Set(body.codes).size).toBe(10)
    expect(await me(token)).toBe('owner@example.test')
    expect((await call('/users/mfa/verify', { token: other, body: { code: code(setup.key, 1) } })).status).toBe(401)

    const stored = JSON.stringify(await runSql({ payload } as never, sql`SELECT * FROM mfa_credentials`))
    expect(stored).not.toContain(setup.key.replaceAll(' ', ''))
    for (const item of body.codes) expect(stored).not.toContain(item)
    expect(await events('owner@example.test')).toEqual(['ACCOUNT_CREATED', 'MFA_ENABLED'])
  })
})

describe('signing in with it', () => {
  it('needs a right code, and takes each code once', async () => {
    const { key } = await enrol('MANAGER')
    const token = await signIn('MANAGER')
    expect(await me(token)).toBeNull()
    expect((await call('/users/mfa/verify', { token, body: { code: code(key, -5) } })).status).toBe(422)
    const now = code(key)
    expect((await call('/users/mfa/verify', { token, body: { code: now } })).status).toBe(200)
    expect(await me(token)).toBe('manager@example.test')
    // Someone who looked over the shoulder cannot use the same code in their own session.
    expect((await call('/users/mfa/verify', { token: await signIn('MANAGER'), body: { code: now } })).status).toBe(422)
    // Roles still decide what is allowed afterwards.
    expect((await call('/audit-log', { method: 'GET', token })).status).toBe(403)
    expect((await call('/users/logout', { token })).status).toBe(200)
    expect(await me(token)).toBeNull()
  })
  it('takes a recovery code once, also when it arrives twice at the same moment', async () => {
    const { codes } = await enrolAgain('MANAGER')
    const tokens = [await signIn('MANAGER'), await signIn('MANAGER')]
    const answers = await Promise.all(tokens.map((token) => call('/users/mfa/verify', { token, body: { code: codes[0]!.toLowerCase().replaceAll('-', ' ') } })))
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 422])
    expect(answers.find(({ status }) => status === 200)!.body.recovery).toBe(9)
    expect(await events('manager@example.test')).toContain('RECOVERY_CODE_USED')
  })
  it('locks after 5 wrong codes, even for a right one and for guesses sent together', async () => {
    const { key, codes } = await enrolAgain('MANAGER')
    const token = await signIn('MANAGER')
    const guesses = await Promise.all(Array.from({ length: 8 }, () => call('/users/mfa/verify', { token, body: { code: 'AAAA-AAAA-AAAA-AAAA' } })))
    expect(guesses.filter(({ status }) => status === 422)).toHaveLength(5)
    expect(guesses.filter(({ status }) => status === 429)).toHaveLength(3)
    expect((await call('/users/mfa/verify', { token, body: { code: code(key) } })).status).toBe(429)
    expect((await call('/users/mfa/verify', { token, body: { code: codes[1] } })).status).toBe(429)
    expect(await events('manager@example.test')).toContain('MFA_LOCKED')
    await forgetSteps()
    expect((await call('/users/mfa/verify', { token, body: { code: code(key) } })).status).toBe(200)
  })
  it('still takes recovery codes when the key for the secrets is lost', async () => {
    const { codes } = await enrolAgain('MANAGER')
    await runSql({ payload } as never, sql`UPDATE mfa_credentials SET secret = 'v1.broken.broken.broken' WHERE user_id = ${users.MANAGER.id}`)
    const token = await signIn('MANAGER')
    expect((await call('/users/mfa/verify', { token, body: { code: '123456' } })).status).toBe(409)
    expect((await call('/users/mfa/verify', { token, body: { code: codes[2] } })).status).toBe(200)
  })
})

describe('sensitive changes', () => {
  it('need a code from the last 10 minutes', async () => {
    const { token, key } = await enrolAgain('OWNER')
    const id = users.CONTENT_EDITOR.id
    const change = (data: object) => call(`/users/${id}`, { method: 'PATCH', token, body: data })
    await age('owner@example.test')
    expect((await change({ name: 'Harmless' })).status).toBe(200)
    for (const data of [{ role: 'OWNER' }, { email: 'new@example.test' }, { password: 'another-long-password' }]) expect((await change(data)).status).toBe(403)
    expect((await call(`/users/${id}`, { method: 'DELETE', token })).status).toBe(403)
    expect((await call(`/users/${users.MANAGER.id}/mfa-reset`, { token })).status).toBe(403)
    for (const path of ['start', 'recovery-codes', 'disable']) expect((await call(`/users/mfa/${path}`, { token })).status).toBe(403)

    expect((await call('/users/mfa/verify', { token, body: { code: code(key) } })).status).toBe(200)
    const editor = await signIn('CONTENT_EDITOR')
    expect((await change({ password: 'another-long-password' })).status).toBe(200)
    expect(await me(editor)).toBeNull() // a new password ends the old sessions
    expect((await change({ password: PASSWORD })).status).toBe(200)
    expect(await events('content_editor@example.test')).toEqual(['ACCOUNT_CREATED', 'PASSWORD_CHANGED', 'PASSWORD_CHANGED'])
  })
  it('a promotion asks for the second step at once', async () => {
    const editor = await signIn('CONTENT_EDITOR')
    expect(await me(editor)).toBeTruthy()
    await payload.update({ collection: 'users', id: users.CONTENT_EDITOR.id, data: { role: 'SHOP_MANAGER' } })
    expect(await me(editor)).toBeNull()
    await payload.update({ collection: 'users', id: users.CONTENT_EDITOR.id, data: { role: 'CONTENT_EDITOR' } })
  })
  it('only a role that does not need it can turn it off', async () => {
    const owner = await enrolAgain('OWNER')
    expect((await call('/users/mfa/disable', { token: owner.token })).status).toBe(403)
    const editor = await enrolAgain('CONTENT_EDITOR')
    expect(await me(await signIn('CONTENT_EDITOR'))).toBeNull()
    expect((await call('/users/mfa/disable', { token: editor.token })).status).toBe(200)
    expect(await me(await signIn('CONTENT_EDITOR'))).toBeTruthy()
  })
  it('keeps the old phone working until the new one has proven itself', async () => {
    const { token, key } = await enrolAgain('OWNER')
    const { body: next } = await call('/users/mfa/start', { token })
    const second = await signIn('OWNER')
    expect((await call('/users/mfa/verify', { token: second, body: { code: code(key) } })).status).toBe(200)
    expect((await call('/users/mfa/enable', { token, body: { code: code(next.key) } })).status).toBe(200)
    await forgetSteps()
    const third = await signIn('OWNER')
    expect((await call('/users/mfa/verify', { token: third, body: { code: code(key) } })).status).toBe(422)
    expect((await call('/users/mfa/verify', { token: third, body: { code: code(next.key) } })).status).toBe(200)
  })
  it('renewing the recovery codes cancels the old ones', async () => {
    const { token, codes } = await enrolAgain('OWNER')
    const { body } = await call('/users/mfa/recovery-codes', { token })
    const next = await signIn('OWNER')
    expect((await call('/users/mfa/verify', { token: next, body: { code: codes[0] } })).status).toBe(422)
    expect((await call('/users/mfa/verify', { token: next, body: { code: body.codes[0] } })).status).toBe(200)
  })
})

describe('a lost phone', () => {
  it('an owner can reset someone else, but nobody resets an owner from a lower role', async () => {
    const owner = await enrolAgain('OWNER')
    const manager = await enrolAgain('MANAGER')
    expect((await call(`/users/${users.OWNER.id}/mfa-reset`, { token: manager.token })).status).toBe(403)
    expect((await call(`/users/${users.OWNER.id}/mfa-reset`, { token: owner.token })).status).toBe(400)
    expect((await call(`/users/${users.MANAGER.id}/mfa-reset`, { token: owner.token })).status).toBe(200)
    expect(await me(manager.token)).toBeNull()
    const again = await enrol('MANAGER')
    expect(await me(again.token)).toBeTruthy()
  })
  it('the server command brings the last owner back in', async () => {
    await resetAccount(payload, users.OWNER, 'Server command')
    expect(await events('owner@example.test')).toContain('MFA_RESET')
    expect(await me((await enrol('OWNER')).token)).toBe('owner@example.test')
  })
  it('nobody can write the security log or read the secrets', async () => {
    const { token } = await enrolAgain('OWNER')
    expect((await call('/audit-log', { method: 'GET', token })).status).toBe(200)
    expect((await call('/audit-log', { token, body: { event: 'MFA_RESET' } })).status).toBe(403)
    for (const path of ['/mfa-credentials', '/mfa-sessions']) expect((await call(path, { method: 'GET', token })).status).toBe(403)
  })
})

it('hashes recovery codes for one account', () => expect(hashRecoveryCode('ABCD-EFGH', 1)).not.toBe(hashRecoveryCode('ABCD-EFGH', 2)))

async function enrolAgain(role: Role) {
  await resetAccount(payload, users[role], 'Test')
  return enrol(role)
}
