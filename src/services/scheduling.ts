import { createLocalReq, type CollectionSlug, type Payload } from 'payload'

import { hasArea, type Area } from '@/access'
import { runSql, sql, transaction } from '@/lib/db'
import type { PayloadJob } from '@/types/payload'

class Undo extends Error {}

/** The reasons of a refused save, in words an editor can act on. */
export function readableProblems(error: unknown): string[] {
  const { data, message } = error as { data?: { errors?: { label?: string; path?: string; message?: string }[] }; message?: string }
  const fields = data?.errors?.map(({ label, path, message: reason }) => `${(label || path || 'Field').replaceAll(' > ', ', ')}: ${reason ?? 'Check this field.'}`)
  return fields?.length ? fields : [message ?? 'It could not be published.']
}

/**
 * Publishes a draft inside a transaction that is always undone. This runs every rule of a real publication,
 * also the ones that look at other records, and changes nothing.
 */
export async function publishingProblems(payload: Payload, collection: CollectionSlug, id: number, user: unknown): Promise<string[]> {
  try {
    await transaction(payload, async (req) => {
      req.user = user as never
      await payload.update({ collection, id, data: { _status: 'published' } as never, overrideAccess: false, user: user as never, req, depth: 0 })
      throw new Undo()
    })
    return []
  } catch (error) {
    return error instanceof Undo ? [] : readableProblems(error)
  }
}

type Input = { type?: string; doc?: { relationTo: CollectionSlug; value: string | number } }
export type ScheduleState = { id: number; state: 'SCHEDULED' | 'DONE' | 'FAILED'; action: 'publish' | 'unpublish'; at: string; problem: string; collection: CollectionSlug; doc: number }

const describe = (job: PayloadJob): ScheduleState | null => {
  const input = job.input as Input | null
  if (!input?.doc) return null
  return {
    id: job.id, collection: input.doc.relationTo, doc: Number(input.doc.value), action: input.type === 'unpublish' ? 'unpublish' : 'publish',
    state: job.hasError ? 'FAILED' : job.completedAt ? 'DONE' : 'SCHEDULED',
    at: job.completedAt ?? job.waitUntil ?? job.updatedAt, problem: (job.error as { message?: string } | null)?.message ?? '',
  }
}
const task = { taskSlug: { equals: 'schedulePublish' } } as const

/** What is planned for one record, and how the last plan ended. */
export async function schedulesOf(payload: Payload, collection: CollectionSlug, id: number) {
  const { docs } = await payload.find({ collection: 'payload-jobs', where: { and: [task, { 'input.doc.relationTo': { equals: collection } }, { 'input.doc.value': { in: [String(id), id] } }] }, sort: '-updatedAt', limit: 20, depth: 0 })
  const all = docs.map(describe).filter((item) => item !== null)
  return { planned: all.filter(({ state }) => state === 'SCHEDULED').sort((a, b) => a.at.localeCompare(b.at)), failed: all.filter(({ state }) => state === 'FAILED'), last: all.find(({ state }) => state === 'DONE') ?? null }
}

const AREA: Partial<Record<CollectionSlug, Area>> = { concerts: 'events', venues: 'events', products: 'commerce' }
/** Plans and failures in the areas of one person, failures first. */
export async function openSchedules(payload: Payload, user: unknown): Promise<ScheduleState[]> {
  const { docs } = await payload.find({ collection: 'payload-jobs', where: { and: [task, { completedAt: { exists: false } }] }, sort: 'waitUntil', limit: 50, depth: 0 })
  return docs.map(describe).filter((item) => item !== null && hasArea(user, AREA[item.collection] ?? 'content')).map((item) => item!).sort((a, b) => Number(b.state === 'FAILED') - Number(a.state === 'FAILED')).slice(0, 8)
}

/** A record that is published now has no open failure any more. */
export const clearFailedSchedules = (req: Parameters<typeof runSql>[0], collection: string, id: number) => runSql(req, sql`
  DELETE FROM payload_jobs WHERE has_error AND task_slug = 'schedulePublish' AND input->'doc'->>'relationTo' = ${collection} AND input->'doc'->>'value' = ${String(id)}`)

/** Publishes, or takes offline, what a failed plan should have done. */
export async function retrySchedule(payload: Payload, jobId: number, user: unknown): Promise<{ ok: true } | { ok: false; status: number; problems: string[] }> {
  const job = await payload.findByID({ collection: 'payload-jobs', id: jobId, depth: 0, disableErrors: true })
  const schedule = job && describe(job)
  if (!schedule || schedule.state !== 'FAILED') return { ok: false, status: 404, problems: ['This plan is no longer open. Load the page again.'] }
  try {
    const req = await createLocalReq({ user: user as never }, payload)
    await payload.update({ collection: schedule.collection, id: schedule.doc, data: { _status: schedule.action === 'publish' ? 'published' : 'draft' } as never, overrideAccess: false, user: user as never, req, depth: 0 })
  } catch (error) {
    return { ok: false, status: (error as { status?: number }).status ?? 400, problems: readableProblems(error) }
  }
  await clearFailedSchedules({ payload } as never, schedule.collection, schedule.doc)
  return { ok: true }
}
