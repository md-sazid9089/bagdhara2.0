import Link from 'next/link'
import type { AdminViewServerProps } from 'payload'

import { hasArea } from '@/access'
import { dhakaDay } from '@/lib/rules'

import { AdminPage } from './AdminPage'

const pad = (value: number) => String(value).padStart(2, '0')

export async function CalendarView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  // The page body must not load data for people who cannot see it.
  if (!hasArea(req.user, 'events')) return <AdminPage area="events" props={props}>{null}</AdminPage>
  const wanted = props.searchParams?.month
  const month = typeof wanted === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(wanted) ? wanted : dhakaDay(new Date()).slice(0, 7)
  const [year, number] = month.split('-').map(Number) as [number, number]
  const days = new Date(Date.UTC(year, number, 0)).getUTCDate()
  const blanks = new Date(Date.UTC(year, number - 1, 1)).getUTCDay()
  const near = (offset: number) => { const date = new Date(Date.UTC(year, number - 1 + offset, 1)); return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}` }
  // A day of margin on both sides covers the time difference. The exact day is compared below.
  const range = { greater_than_equal: new Date(Date.UTC(year, number - 1, 0)).toISOString(), less_than: new Date(Date.UTC(year, number, 2)).toISOString() }
  const [concerts, bookings] = await Promise.all([
    req.payload.find({ collection: 'concerts', where: { date: range }, pagination: false, depth: 0, draft: true, req }),
    req.payload.find({ collection: 'booking-requests', where: { and: [{ proposedDate: range }, { status: { not_in: ['DECLINED', 'CANCELLED'] } }] }, pagination: false, depth: 0, req }),
  ])
  const entries = [
    ...concerts.docs.map((doc) => ({ key: `c${doc.id}`, day: dhakaDay(doc.date), href: `/admin/collections/concerts/${doc.id}`, text: doc.title, booking: false })),
    ...bookings.docs.filter((doc) => !doc.concert).map((doc) => ({ key: `b${doc.id}`, day: dhakaDay(doc.proposedDate!), href: `/admin/collections/booking-requests/${doc.id}`, text: `Booking: ${doc.city}, ${doc.status.replaceAll('_', ' ').toLowerCase()}`, booking: true })),
  ]
  return (
    <AdminPage area="events" props={props}>
      <h1>Calendar</h1>
      <p className="bd-lead">Concerts are green. Open booking requests are yellow.</p>
      <div className="bd-month">
        <Link href={`/admin/calendar?month=${near(-1)}`}>Previous month</Link>
        <strong>{new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, number - 1, 1)))}</strong>
        <Link href={`/admin/calendar?month=${near(1)}`}>Next month</Link>
      </div>
      <div className="bd-cal">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name) => <div key={name} className="bd-dow">{name}</div>)}
        {Array.from({ length: blanks }, (_, i) => <div key={`x${i}`} className="bd-quiet" />)}
        {Array.from({ length: days }, (_, i) => {
          const today = entries.filter((entry) => entry.day === `${month}-${pad(i + 1)}`)
          return <div key={i} className={today.length ? undefined : 'bd-quiet'}>{i + 1}{today.map((entry) => <Link key={entry.key} href={entry.href} className={entry.booking ? 'bd-booking' : undefined}>{entry.text}</Link>)}</div>
        })}
      </div>
      {!entries.length && <p className="bd-empty">Nothing is planned in this month.</p>}
    </AdminPage>
  )
}
