import type { PayloadHandler } from 'payload'
import { commitTransaction, initTransaction, killTransaction } from 'payload'

import { hasArea } from '@/access'
import { runSql, sql } from '@/lib/db'

/** Turns a confirmed booking into a draft concert that is not public. */
export const convertBooking: PayloadHandler = async (req) => {
  if (!hasArea(req.user, 'events')) return Response.json({ message: 'Not allowed.' }, { status: 403 })
  const id = Number(req.routeParams?.id)
  if (!Number.isInteger(id)) return Response.json({ message: 'Booking not found.' }, { status: 404 })

  await initTransaction(req)
  const stop = async (message: string, status: number) => {
    await killTransaction(req)
    return Response.json({ message }, { status })
  }
  try {
    const [locked] = await runSql(req, sql`SELECT id FROM booking_requests WHERE id = ${id} FOR UPDATE`)
    if (!locked) return stop('Booking not found.', 404)
    const booking = await req.payload.findByID({ collection: 'booking-requests', id, depth: 0, req })
    if (booking.concert) return stop('This booking already has a concert.', 409)
    if (booking.status !== 'CONFIRMED') return stop('Set the status to Confirmed and save first.', 409)
    if (!booking.proposedDate) return stop('Add the agreed date first.', 409)

    const venueName = booking.venue?.trim() || `Venue to be announced, ${booking.city}`
    const existing = await req.payload.find({
      collection: 'venues', depth: 0, limit: 1, draft: true, req,
      where: { and: [{ name: { equals: venueName } }, { city: { equals: booking.city } }] },
    })
    const venue = existing.docs[0] ?? (await req.payload.create({
      collection: 'venues', draft: true, req,
      data: { name: venueName, city: booking.city, region: 'bd', slug: `${venueName} ${booking.city} ${id}`, _status: 'draft' },
    }))
    const concert = await req.payload.create({
      collection: 'concerts', draft: true, req,
      data: {
        title: `${booking.city}, ${booking.proposedDate.slice(0, 10)}`,
        slug: `${booking.city} ${booking.proposedDate.slice(0, 10)} ${id}`,
        date: booking.proposedDate, venue: venue.id, eventStatus: 'SCHEDULED',
        isPublic: false, isSample: false, booking: id, _status: 'draft',
      },
    })
    await req.payload.update({ collection: 'booking-requests', id, data: { concert: concert.id }, req })
    await commitTransaction(req)
    return Response.json({ concertId: concert.id })
  } catch (error) {
    await killTransaction(req)
    req.payload.logger.error({ err: error, bookingId: id }, 'Booking conversion failed')
    return Response.json({ message: 'The concert could not be created.' }, { status: 500 })
  }
}
