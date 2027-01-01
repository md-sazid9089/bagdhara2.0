import Link from 'next/link'
import type { ServerProps } from 'payload'

import { hasArea } from '@/access'

export function NavLinks({ user }: ServerProps) {
  if (!user) return null
  return (
    <div className="nav-group">
      {hasArea(user, 'events') && <>
        <Link className="nav__link" href="/admin/calendar" prefetch={false}><span className="nav__link-label">Calendar</span></Link>
        <Link className="nav__link" href="/admin/analytics" prefetch={false}><span className="nav__link-label">Analytics</span></Link>
      </>}
      <Link className="nav__link" href="/admin/two-step" prefetch={false}><span className="nav__link-label">Two-step sign-in</span></Link>
    </div>
  )
}
