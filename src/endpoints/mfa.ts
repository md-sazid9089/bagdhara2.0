import type { Endpoint, PayloadRequest } from 'payload'

import { hasArea } from '@/access'
import { disable, enable, endSession, refusal, renewRecoveryCodes, requireRecentConfirmation, resetAccount, staffSession, startSetup, verify, type StaffSession } from '@/services/mfa'

/** These addresses must work before the second step, so they look up the session themselves. Payload still checks the origin of the cookie. */
const post = (path: string, work: (session: StaffSession, code: string, req: PayloadRequest) => Promise<object | void>): Endpoint => ({
  path: `/mfa/${path}`,
  method: 'post',
  handler: async (req) => {
    const session = await staffSession(req.payload, req.headers)
    if (!session) throw refusal('Sign in with your password first.', 401)
    const body = (await req.json?.().catch(() => null)) as { code?: unknown } | null
    const code = typeof body?.code === 'string' ? body.code.slice(0, 40) : ''
    return Response.json((await work(session, code, req)) ?? { ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  },
})

export const mfaEndpoints: Endpoint[] = [
  post('start', (session, _code, req) => startSetup(req.payload, session)),
  post('enable', async (session, code, req) => ({ codes: await enable(req.payload, session, code) })),
  post('verify', (session, code, req) => verify(req.payload, session, code)),
  post('recovery-codes', async (session, _code, req) => ({ codes: await renewRecoveryCodes(req.payload, session) })),
  post('disable', (session, _code, req) => disable(req.payload, session)),
  // Payload's own sign-out needs a finished sign-in, so a half-finished one ends here.
  post('leave', ({ user, sid }, _code, req) => endSession(req, user.id, sid)),
  {
    path: '/:id/mfa-reset',
    method: 'post',
    handler: async (req) => {
      if (!hasArea(req.user, 'owner')) throw refusal('Only an owner can do this.', 403)
      await requireRecentConfirmation(req)
      const id = Number(req.routeParams?.id)
      if (id === req.user?.id) throw refusal('Use "Two-step sign-in" in the menu for your own account.')
      const account = Number.isInteger(id) ? await req.payload.findByID({ collection: 'users', id, disableErrors: true, req }) : null
      if (!account) throw refusal('This account does not exist.', 404)
      await resetAccount(req.payload, account, req.user!.email!)
      return Response.json({ ok: true })
    },
  },
]
