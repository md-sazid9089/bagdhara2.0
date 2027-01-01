import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'

import { contentVersion, tidyContentChanges } from '@/hooks/revalidate'
import { runSql, sql } from '@/lib/db'
import { openSchedules, publishingProblems, retrySchedule, schedulesOf } from '@/services/scheduling'
import type { User } from '@/types/payload'

vi.hoisted(() => { process.env.DATABASE_URL += '_publishing' })

let payload: Payload
const users = {} as Record<'CONTENT_EDITOR' | 'SHOP_MANAGER', User & { collection: 'users' }>
beforeAll(async () => {
  payload = await getPayload({ config })
  for (const role of ['CONTENT_EDITOR', 'SHOP_MANAGER'] as const) users[role] = { ...(await payload.create({ collection: 'users', data: { name: role, email: `${role}@example.test`, password: 'integration-pass', role } })), collection: 'users' }
})
afterAll(() => payload?.destroy())

const album = async () => (await payload.find({ collection: 'albums', draft: true, limit: 1 })).docs[0] ?? payload.create({ collection: 'albums', data: { title: 'Album' }, draft: true })
const publicVideos = async () => (await payload.find({ collection: 'live-videos', overrideAccess: false })).docs.map(({ id }) => id)
const schedule = (id: number) => payload.jobs.queue({ task: 'schedulePublish', input: { type: 'publish', doc: { relationTo: 'live-videos', value: String(id) }, user: { relationTo: 'users', value: users.CONTENT_EDITOR.id } } as never })

it('names what is missing, without touching the draft', async () => {
  const draft = await payload.create({ collection: 'live-videos', data: { title: 'Half a video' }, draft: true })
  const problems = await publishingProblems(payload, 'live-videos', draft.id, users.CONTENT_EDITOR)
  expect(problems.length).toBeGreaterThan(0)
  expect(problems.join()).toMatch(/Youtube|Photo/i)
  const after = await payload.findByID({ collection: 'live-videos', id: draft.id, draft: true })
  expect(after).toMatchObject({ title: 'Half a video', _status: 'draft', updatedAt: draft.updatedAt })
  expect((await payload.countVersions({ collection: 'live-videos', where: { parent: { equals: draft.id } } })).totalDocs).toBe(1)
  expect(await publishingProblems(payload, 'live-videos', draft.id, users.SHOP_MANAGER)).toEqual([expect.stringMatching(/not allowed/)])
})

it('keeps a failure on record, keeps the draft private, and lets the editor correct it', async () => {
  const draft = await payload.create({ collection: 'live-videos', data: { title: 'Scheduled too early' }, draft: true })
  await schedule(draft.id)
  expect((await schedulesOf(payload, 'live-videos', draft.id)).planned).toHaveLength(1)
  await payload.jobs.run({ silent: true })

  const { planned, failed } = await schedulesOf(payload, 'live-videos', draft.id)
  expect(planned).toHaveLength(0)
  expect(failed[0]).toMatchObject({ state: 'FAILED', action: 'publish', problem: expect.stringContaining('invalid') })
  expect(await publicVideos()).not.toContain(draft.id)
  expect((await openSchedules(payload, users.CONTENT_EDITOR))[0]).toMatchObject({ state: 'FAILED', doc: draft.id })
  expect(await openSchedules(payload, users.SHOP_MANAGER)).toEqual([])

  const early = await retrySchedule(payload, failed[0]!.id, users.CONTENT_EDITOR)
  expect(early).toMatchObject({ ok: false, problems: expect.arrayContaining([expect.stringMatching(/required/)]) })
  const stranger = await retrySchedule(payload, failed[0]!.id, users.SHOP_MANAGER)
  expect(stranger).toMatchObject({ ok: false, status: 403 })

  const photo = await payload.create({ collection: 'media', data: { alt: 'x' }, filePath: 'public/assets/brand/wordmark.webp' })
  await payload.update({ collection: 'live-videos', id: draft.id, data: { youtubeId: 'dQw4w9WgXcQ', photo: photo.id }, draft: true })
  expect(await retrySchedule(payload, failed[0]!.id, users.CONTENT_EDITOR)).toEqual({ ok: true })
  expect(await publicVideos()).toContain(draft.id)
  expect((await schedulesOf(payload, 'live-videos', draft.id)).failed).toHaveLength(0)
  expect(await retrySchedule(payload, failed[0]!.id, users.CONTENT_EDITOR)).toMatchObject({ ok: false, status: 404 })
})

it('remembers what was published on schedule', async () => {
  const item = await album()
  const photo = (await payload.find({ collection: 'media', limit: 1 })).docs[0]!
  await payload.update({ collection: 'albums', id: item.id, data: { cover: photo.id }, draft: true })
  await payload.jobs.queue({ task: 'schedulePublish', input: { type: 'publish', doc: { relationTo: 'albums', value: item.id } } })
  await payload.jobs.run()
  expect((await schedulesOf(payload, 'albums', item.id)).last).toMatchObject({ state: 'DONE', action: 'publish' })
})

it('changes the shared content version for every kind of change, and only when it is saved', async () => {
  let version = await contentVersion(payload)
  const moved = async (name: string) => {
    const next = await contentVersion(payload)
    expect(next, name).not.toBe(version)
    version = next
  }
  const item = await album()
  await payload.update({ collection: 'albums', id: item.id, data: { title: 'New title', _status: 'published' } })
  await moved('edit')
  await payload.update({ collection: 'albums', id: item.id, data: { _status: 'draft' } })
  await moved('unpublish')
  await payload.delete({ collection: 'albums', id: item.id })
  await moved('delete')
  await payload.updateGlobal({ slug: 'site-settings', data: { title: 'x', description: 'y' } })
  await moved('settings')
  const photo = (await payload.find({ collection: 'media', limit: 1 })).docs[0]!
  await payload.update({ collection: 'media', id: photo.id, data: {}, filePath: 'public/assets/images/johny.webp' })
  await moved('media replacement')
  const draft = await payload.create({ collection: 'live-videos', data: { title: 'x' }, draft: true })
  await moved('create')
  await publishingProblems(payload, 'live-videos', draft.id, users.CONTENT_EDITOR)
  expect(await contentVersion(payload)).toBe(version)
})

it('stays new when the record of changes is shortened', async () => {
  await runSql({ payload } as never, sql`INSERT INTO content_changes (created_at) SELECT now() - interval '2 hours' FROM generate_series(1, 2100)`)
  const before = await contentVersion(payload)
  await tidyContentChanges(payload)
  const after = await contentVersion(payload)
  expect(after).not.toBe(before)
  expect(Number(after.split(':')[0])).toBeGreaterThan(Number(before.split(':')[0]))
  expect(Number(after.split(':')[1])).toBeLessThan(200)
})
