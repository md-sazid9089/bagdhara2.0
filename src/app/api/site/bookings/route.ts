import { problem, readJson } from '@/lib/http'
import { recordEvent } from '@/services/analytics'
import { notifyBand } from '@/services/notify'
import { cms } from '@/services/payload'
import { withinLimit } from '@/services/rate-limit'
import { bookingSchema } from '@/services/schemas'

export async function POST(request: Request) {
  const parsed = await readJson(request, bookingSchema)
  if ('response' in parsed) return parsed.response
  const { website, ...booking } = parsed.data
  if (website) return problem('The booking could not be sent.', 400)

  const payload = await cms()
  const findEarlier = async () =>
    (await payload.find({ collection: 'booking-requests', where: { submissionKey: { equals: booking.submissionKey } }, limit: 1, depth: 0 })).docs[0]
  try {
    const earlier = await findEarlier()
    if (earlier) return Response.json({ reference: earlier.reference })
    if (!(await withinLimit(payload, request.headers, 'booking', 8, 3600))) {
      return problem('Too many booking requests. Try again in an hour.', 429)
    }
    const saved = await payload.create({ collection: 'booking-requests', data: { ...booking, status: 'NEW' }, depth: 0 })
    await recordEvent(payload, { type: 'booking_submit', path: '/' })

    // The request is stored. A failed email must not look like a failed booking.
    const notificationStatus = await notifyBand(payload, `Booking request ${saved.reference}: ${saved.city}`, [
      ['Name', saved.fullName], ['Organization', saved.organization], ['Phone', saved.phone], ['Email', saved.email],
      ['Event', saved.eventType], ['Date', saved.proposedDate?.slice(0, 10)], ['Other date', saved.alternativeDate?.slice(0, 10)],
      ['City', saved.city], ['Venue', saved.venue], ['Audience', saved.audience], ['Budget', saved.budgetRange], ['Requirements', saved.requirements],
    ])
    await payload
      .update({ collection: 'booking-requests', id: saved.id, data: { notificationStatus } })
      .catch((error) => payload.logger.error({ err: error, id: saved.id }, 'Notification status was not saved'))
    return Response.json({ reference: saved.reference }, { status: 201 })
  } catch (error) {
    const winner = await findEarlier().catch(() => undefined)
    if (winner) return Response.json({ reference: winner.reference })
    payload.logger.error({ err: error }, 'Booking request failed')
    return problem('The booking could not be saved. Please try again.', 500)
  }
}
