import type { CollectionSlug, UIFieldServerProps } from 'payload'

import { publishingProblems, schedulesOf } from '@/services/scheduling'

import { RetrySchedule } from './RetrySchedule'

const time = (value: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value))

/** Shows planned, finished and failed scheduled publishing above the fields of a record. */
export async function SchedulePanel({ data, req, collectionSlug }: UIFieldServerProps) {
  const id = Number(data?.id)
  if (!id || !req.user) return null
  const collection = collectionSlug as CollectionSlug
  const { planned, failed, last } = await schedulesOf(req.payload, collection, id)
  const next = planned.find(({ action }) => action === 'publish')
  const missing = next ? await publishingProblems(req.payload, collection, id, req.user) : []
  const failure = failed[0]
  if (!planned.length && !failure && !last) return null
  return (
    <div className="bd-schedule">
      {failure && (
        <div className="bd-notice" role="alert">
          <strong>{failure.action === 'publish' ? 'Scheduled publishing failed' : 'Scheduled unpublishing failed'} on {time(failure.at)}.</strong>
          <p>{failure.problem} The draft is kept, and nothing changed on the website. Correct it, save the draft, then try again or choose a new time.</p>
          <RetrySchedule id={failure.id} action={failure.action} />
        </div>
      )}
      {planned.map((item) => <p key={item.id} className="bd-notice ok">{item.action === 'publish' ? 'Will be published' : 'Will be taken offline'} on {time(item.at)} (Bangladesh time).</p>)}
      {missing.length > 0 && <div className="bd-notice" role="alert"><strong>The scheduled publishing will fail unless you correct this first:</strong><ul>{missing.map((problem) => <li key={problem}>{problem}</li>)}</ul></div>}
      {!planned.length && !failure && last && <p className="bd-notice ok">{last.action === 'publish' ? 'Published' : 'Taken offline'} on schedule, {time(last.at)}.</p>}
    </div>
  )
}
