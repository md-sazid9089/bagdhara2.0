import Link from 'next/link'
import type { UIFieldServerProps } from 'payload'

import { hasArea } from '@/access'
import { dhakaDay } from '@/lib/rules'
import type { BookingRequest } from '@/types/payload'

import { ConvertButton } from './ConvertButton'

/** Shows date conflicts and turns a confirmed booking into a concert. */
export async function BookingPanel({ data, req }: UIFieldServerProps) {
  const booking = data as Partial<BookingRequest> | undefined
  if (!booking?.id || !hasArea(req.user, 'events')) return null
  const days = [booking.proposedDate, booking.alternativeDate].filter((value): value is string => Boolean(value)).map(dhakaDay)
  const around = (field: string) => ({
    or: days.map((day) => {
      const start = new Date(`${day}T00:00:00+06:00`)
      return { [field]: { greater_than_equal: start.toISOString(), less_than: new Date(start.getTime() + 86_400_000).toISOString() } }
    }),
  })
  const [concerts, others] = days.length
    ? await Promise.all([
        req.payload.find({ collection: 'concerts', draft: true, depth: 0, limit: 10, req, where: { and: [around('date'), { eventStatus: { not_equals: 'CANCELLED' } }, { isSample: { not_equals: true } }] } }),
        req.payload.find({ collection: 'booking-requests', depth: 0, limit: 10, req, where: { and: [around('proposedDate'), { id: { not_equals: booking.id } }, { status: { in: ['TENTATIVE', 'NEGOTIATING', 'CONFIRMED'] } }] } }),
      ])
    : [{ docs: [] }, { docs: [] }]
  const concertId = typeof booking.concert === 'object' ? booking.concert?.id : booking.concert
  const conflicts = [
    ...concerts.docs.filter((doc) => doc.id !== concertId).map((doc) => ({ href: `/admin/collections/concerts/${doc.id}`, text: `Concert: ${doc.title}` })),
    ...others.docs.map((doc) => ({ href: `/admin/collections/booking-requests/${doc.id}`, text: `Booking ${doc.reference}: ${doc.city}, ${doc.status.toLowerCase()}` })),
  ]
  return (
    <div>
      {conflicts.length > 0 ? (
        <div className="bd-notice" role="alert"><strong>Another event has the same date.</strong><ul>{conflicts.map((item) => <li key={item.href}><Link href={item.href}>{item.text}</Link></li>)}</ul></div>
      ) : days.length > 0 && <div className="bd-notice ok">No other event on {days.join(' or ')}.</div>}
      {concertId ? (
        <p className="bd-notice ok">This booking has a concert. <Link href={`/admin/collections/concerts/${concertId}`}>Open the concert</Link></p>
      ) : <ConvertButton id={booking.id} confirmed={booking.status === 'CONFIRMED'} />}
    </div>
  )
}
