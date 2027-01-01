import { DefaultTemplate, MinimalTemplate } from '@payloadcms/next/templates'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'
import { getSafeRedirect } from 'payload/shared'

import { mfaRequired, staffSession } from '@/services/mfa'

import { TwoStep } from './TwoStep'

/** Before sign-in is complete this page stands alone. Afterwards it is a settings page inside the dashboard. */
export async function TwoStepView(props: AdminViewServerProps) {
  const { initPageResult: { req, permissions, visibleEntities, locale }, params, searchParams } = props
  const session = await staffSession(req.payload, await headers())
  if (!session) redirect('/admin/login')
  const next = getSafeRedirect({ fallbackTo: '/admin', redirectTo: searchParams?.redirect ?? '' })
  const content = (
    <div className="bd-two">
      <TwoStep state={session.state} enabled={session.enabled} recent={session.recent} codesLeft={session.codesLeft} required={mfaRequired(session.user.role)} email={session.user.email} next={next} />
    </div>
  )
  if (session.state !== 'ok') return <MinimalTemplate>{content}</MinimalTemplate>
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user ?? undefined} visibleEntities={visibleEntities}>
      <div className="bd-view">{content}</div>
    </DefaultTemplate>
  )
}
