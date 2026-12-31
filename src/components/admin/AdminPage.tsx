import { DefaultTemplate } from '@payloadcms/next/templates'
import type { AdminViewServerProps } from 'payload'
import type { ReactNode } from 'react'

import { hasArea, type Area } from '@/access'

/** The admin frame around our own views. It checks the role on the server. */
export function AdminPage({ area, props, children }: { area: Area; props: AdminViewServerProps; children: ReactNode }) {
  const { initPageResult: { req, permissions, visibleEntities }, params, searchParams } = props
  return (
    <DefaultTemplate i18n={req.i18n} locale={props.initPageResult.locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user ?? undefined} visibleEntities={visibleEntities}>
      <div className="bd-view">{hasArea(req.user, area) ? children : <h1>You do not have access to this page</h1>}</div>
    </DefaultTemplate>
  )
}
