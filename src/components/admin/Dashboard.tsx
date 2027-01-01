import Link from 'next/link'
import type { CollectionSlug, ServerProps, Where } from 'payload'

import { hasArea } from '@/access'
import { runSql, sql } from '@/lib/db'
import { dhakaDay, taka } from '@/lib/rules'
import { openSchedules } from '@/services/scheduling'

const day = (value?: string | null) => (value ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)) : 'No date')
const time = (value: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
const words = (value: string) => value.replaceAll('_', ' ').toLowerCase()

type Row = { id: string; href: string; text: string; note: string }
function List({ title, rows, empty }: { title: string; rows: Row[]; empty: string }) {
  return (
    <section>
      <h2>{title}</h2>
      {rows.length ? (
        <ul className="bd-list">{rows.map((row) => <li key={row.id}><Link href={row.href} prefetch={false}>{row.text}</Link><span>{row.note}</span></li>)}</ul>
      ) : <p className="bd-empty">{empty}</p>}
    </section>
  )
}

/** Live numbers from the database. Each role sees only its own areas. */
export async function Dashboard({ payload, user }: ServerProps) {
  const content = hasArea(user, 'content')
  const events = hasArea(user, 'events')
  const commerce = hasArea(user, 'commerce')
  const audience = hasArea(user, 'audience')
  // Like the website: a concert stays upcoming until its day in Dhaka is over.
  const today = new Date(`${dhakaDay(new Date())}T00:00:00+06:00`).toISOString()
  const count = async (when: boolean, collection: CollectionSlug, where: Where = {}) => (when ? (await payload.count({ collection, where })).totalDocs : 0)
  const upcoming: Where = { and: [{ date: { greater_than_equal: today } }, { eventStatus: { not_in: ['CANCELLED', 'COMPLETED'] } }, { isSample: { not_equals: true } }] }

  const [tracks, concerts, bookings, openOrders, subscribers, plays, lowStock, nextConcerts, inbox, orders] = await Promise.all([
    count(content, 'tracks', { _status: { equals: 'published' } }),
    count(events, 'concerts', upcoming),
    count(events, 'booking-requests', { status: { in: ['NEW', 'UNDER_REVIEW'] } }),
    // An order whose payment time is over holds no stock and needs no work, so it is not counted as open.
    count(commerce, 'orders', { and: [{ status: { in: ['PENDING', 'CONFIRMED', 'PROCESSING'] } }, { reservationStatus: { not_equals: 'EXPIRED' } }] }),
    count(audience, 'subscribers', { status: { equals: 'SUBSCRIBED' } }),
    count(audience, 'analytics-events', { type: { equals: 'play_start' } }),
    commerce ? runSql({ payload } as never, sql`SELECT v.id, v.sku, v.label, v.stock, p.name FROM product_variants v JOIN products p ON p.id = v.product_id WHERE v.active AND v.stock <= COALESCE(v.low_stock_at, 0) ORDER BY v.stock LIMIT 8`) : [],
    events ? payload.find({ collection: 'concerts', where: upcoming, sort: 'date', limit: 5, depth: 1 }) : null,
    events ? payload.find({ collection: 'booking-requests', where: { status: { in: ['NEW', 'UNDER_REVIEW'] } }, sort: '-createdAt', limit: 5, depth: 0 }) : null,
    commerce ? payload.find({ collection: 'orders', sort: '-createdAt', limit: 5, depth: 0 }) : null,
  ])

  const sources: [boolean, CollectionSlug, string][] = [
    [content, 'tracks', 'title'], [content, 'albums', 'title'], [content, 'band-members', 'name'], [content, 'story-milestones', 'title'],
    [events, 'concerts', 'title'], [events, 'booking-requests', 'reference'], [commerce, 'orders', 'orderNumber'], [commerce, 'products', 'name'],
  ]
  const activity = (await Promise.all(sources.filter(([allowed]) => allowed).map(async ([, collection, field]) => {
    const { docs } = await payload.find({ collection, sort: '-updatedAt', limit: 5, depth: 0, draft: true })
    return docs.map((doc) => {
      const record = doc as unknown as Record<string, unknown> & { id: number; updatedAt: string }
      return { id: `${collection}-${record.id}`, at: record.updatedAt, href: `/admin/collections/${collection}/${record.id}`, text: `${String(record[field] ?? record.id)} (${collection.replaceAll('-', ' ')})`, note: time(record.updatedAt) }
    })
  }))).flat().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8)

  const attention = commerce ? await runSql({ payload } as never, sql`SELECT id, order_number, reconciliation FROM orders WHERE reconciliation NOT IN ('NONE', 'RESOLVED') ORDER BY updated_at DESC LIMIT 8`) : []
  const schedules = await Promise.all((await openSchedules(payload, user)).map(async (item) => {
    const doc = (await payload.findByID({ collection: item.collection, id: item.doc, draft: true, depth: 0, disableErrors: true })) as unknown as Record<string, unknown> | null
    const title = String(doc?.title ?? doc?.name ?? doc?.caption ?? item.doc)
    return { id: `j${item.id}`, href: `/admin/collections/${item.collection}/${item.doc}`, text: `${title} (${item.collection.replaceAll('-', ' ')})`, note: item.state === 'FAILED' ? 'Failed: open to correct' : `${item.action}, ${time(item.at)}` }
  }))

  const cards: [boolean, string, number, string][] = [
    [content, 'Published tracks', tracks, '/admin/collections/tracks'],
    [events, 'Upcoming concerts', concerts, '/admin/calendar'],
    [events, 'Pending bookings', bookings, '/admin/collections/booking-requests'],
    [commerce, 'Open orders', openOrders, '/admin/collections/orders'],
    [commerce, 'Low-stock items', lowStock.length, '/admin/collections/product-variants'],
    [audience, 'Subscribers', subscribers, '/admin/collections/subscribers'],
    [audience, 'Music plays', plays, '/admin/analytics'],
  ]
  return (
    <div className="bd-dash">
      <div className="bd-cards">
        {cards.filter(([allowed]) => allowed).map(([, label, value, href]) => <Link key={label} className="bd-card" href={href} prefetch={false}><b>{value.toLocaleString('en-US')}</b>{label}</Link>)}
      </div>
      <div className="bd-cols">
        {nextConcerts && <List title="Upcoming concerts" empty="No confirmed concerts yet." rows={nextConcerts.docs.map((doc) => ({ id: `c${doc.id}`, href: `/admin/collections/concerts/${doc.id}`, text: doc.title, note: `${day(doc.date)}${doc.isPublic ? '' : ', not public'}` }))} />}
        {inbox && <List title="Pending bookings" empty="No bookings are waiting." rows={inbox.docs.map((doc) => ({ id: `b${doc.id}`, href: `/admin/collections/booking-requests/${doc.id}`, text: `${doc.fullName}, ${doc.city}`, note: day(doc.proposedDate) }))} />}
        {orders && <List title="Recent orders" empty="No orders yet." rows={orders.docs.map((doc) => ({ id: `o${doc.id}`, href: `/admin/collections/orders/${doc.id}`, text: doc.orderNumber, note: `${taka(doc.total)}, ${words(doc.status)}` }))} />}
        {commerce && <List title="Low stock" empty="Everything is in stock." rows={lowStock.map((row) => ({ id: `s${row.id}`, href: `/admin/collections/product-variants/${row.id}`, text: `${row.name}${row.label ? `, ${row.label}` : ''}`, note: `${row.stock} left` }))} />}
        {schedules.length > 0 && <List title="Scheduled publishing" empty="" rows={schedules} />}
        {attention.length > 0 && <List title="Payments that need attention" empty="" rows={attention.map((row) => ({ id: `a${row.id}`, href: `/admin/collections/orders/${row.id}`, text: String(row.order_number), note: words(String(row.reconciliation)) }))} />}
        <List title="Recent activity" empty="Nothing has changed yet." rows={activity} />
      </div>
    </div>
  )
}
