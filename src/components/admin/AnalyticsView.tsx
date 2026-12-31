import Link from 'next/link'
import type { AdminViewServerProps } from 'payload'

import { hasArea } from '@/access'
import { runSql, sql } from '@/lib/db'

import { AdminPage } from './AdminPage'

const LABELS: Record<string, string> = {
  page_view: 'Page views', play_start: 'Songs started', track_listen: 'Songs listened to (30 seconds or more)', ticket_click: 'Ticket link clicks',
  booking_submit: 'Booking requests', product_view: 'Product views', add_to_bag: 'Added to bag', order_placed: 'Orders',
}

export async function AnalyticsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!hasArea(req.user, 'audience')) return <AdminPage area="audience" props={props}>{null}</AdminPage>
  const days = props.searchParams?.days === '7' ? 7 : props.searchParams?.days === '90' ? 90 : 30
  const [totals, songs] = await Promise.all([
    runSql(req, sql`SELECT type::text AS type, count(*)::int AS total FROM analytics_events WHERE created_at > now() - ${days} * interval '1 day' GROUP BY type`),
    runSql(req, sql`SELECT subject, count(*) FILTER (WHERE type = 'play_start')::int AS plays, count(*) FILTER (WHERE type = 'track_listen')::int AS listens
      FROM analytics_events WHERE type IN ('play_start', 'track_listen') AND subject IS NOT NULL AND created_at > now() - ${days} * interval '1 day' GROUP BY subject ORDER BY plays DESC LIMIT 20`),
  ])
  const byType = new Map(totals.map((row) => [String(row.type), Number(row.total)]))
  return (
    <AdminPage area="audience" props={props}>
      <h1>Analytics</h1>
      <p className="bd-lead">Counts from this website only. No visitor is identified, so one person can be counted more than once.</p>
      <div className="bd-month">{[7, 30, 90].map((value) => (value === days ? <strong key={value}>Last {value} days</strong> : <Link key={value} href={`/admin/analytics?days=${value}`}>Last {value} days</Link>))}</div>
      <table className="bd-table"><thead><tr><th>What happened</th><th>Times</th></tr></thead>
        <tbody>{Object.entries(LABELS).map(([type, label]) => <tr key={type}><td>{label}</td><td>{(byType.get(type) ?? 0).toLocaleString('en-US')}</td></tr>)}</tbody>
      </table>
      <h2 style={{ marginTop: 32 }}>Songs</h2>
      {songs.length ? (
        <table className="bd-table"><thead><tr><th>Song</th><th>Started</th><th>Listened to</th></tr></thead>
          <tbody>{songs.map((row) => <tr key={String(row.subject)}><td>{String(row.subject)}</td><td>{Number(row.plays)}</td><td>{Number(row.listens)}</td></tr>)}</tbody>
        </table>
      ) : <p className="bd-empty">No songs were played in this period.</p>}
    </AdminPage>
  )
}
