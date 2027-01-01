import { mkdir, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import config from '@payload-config'
import { getPayload, handleEndpoints, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'

import { runSql, sql } from '@/lib/db'
import { IMAGE_SIZES } from '@/lib/media-names'
import { copyToBucket, createMissingSizes } from '@/services/media-maintenance'

import { startBucket } from '../support/bucket.mjs'

vi.hoisted(() => {
  process.env.DATABASE_URL += '_bucket'
  process.env.MEDIA_DIR += '/before-r2'
  Object.assign(process.env, { R2_ENDPOINT: 'http://127.0.0.1:4912', R2_BUCKET: 'test', R2_ACCESS_KEY_ID: 'x', R2_SECRET_ACCESS_KEY: 'y' })
})
const folder = process.env.MEDIA_DIR!
let payload: Payload
let bucket: Awaited<ReturnType<typeof startBucket>>
const picture = (width: number) => sharp({ create: { width, height: width / 2, channels: 3, background: '#0f1d19' } }).jpeg().toBuffer()
const get = (url: string) => handleEndpoints({ config, request: new Request(new URL(url, 'http://localhost:3000')) })
beforeAll(async () => {
  bucket = await startBucket(4912)
  payload = await getPayload({ config })
  await mkdir(folder, { recursive: true })
})
afterAll(async () => { await payload?.destroy(); await bucket?.close() })

/** A record from the time when files were on this computer. */
async function localRecord(name: string, data: Buffer) {
  await writeFile(path.join(folder, name), data)
  const [row] = await runSql({ payload } as never, sql`INSERT INTO media (alt, filename, original_filename, mime_type, filesize, width, height, prefix) VALUES (${name}, ${name}, ${name}, 'image/jpeg', ${data.length}, 400, 200, '') RETURNING id`)
  return Number(row!.id)
}

it('stores uploads under their own name, whatever lies in ./media', async () => {
  const data = await picture(400)
  await writeFile(path.join(folder, 'cover.jpg'), 'left over')
  const create = () => payload.create({ collection: 'media', data: { alt: 'x' }, file: { name: 'cover.jpg', data, mimetype: 'image/jpeg', size: data.length } })
  const [one, two] = await Promise.all([create(), create()])
  expect(one.filename).not.toBe(two.filename)
  expect(one.filename).toMatch(/^cover-[0-9a-f]{10}\.jpg$/)
  expect(bucket.objects.get(one.filename!)!.body).toEqual(data)
  expect((await get(one.url!)).status).toBe(200)
})

it('gives a browser that uploads straight to R2 a unique name too', async () => {
  const { getGenerated } = { getGenerated: config.then((result) => result.endpoints.find(({ path: route }) => route.startsWith('/storage-s3-generate-signed-url'))!) }
  const endpoint = await getGenerated
  const user = await payload.create({ collection: 'users', data: { name: 'x', email: 'x@example.test', password: 'integration-pass', role: 'CONTENT_EDITOR' } })
  const { createLocalReq } = await import('payload')
  const sign = async () => {
    const req = await createLocalReq({ user: { ...user, collection: 'users' } as never }, payload)
    req.json = async () => ({ collectionSlug: 'media', filename: 'stage.jpg', filesize: 100, mimeType: 'image/jpeg' })
    return (await (await endpoint.handler(req)).json()) as { filename: string; url: string }
  }
  const [one, two] = [await sign(), await sign()]
  expect(one.filename).toMatch(/^stage-[0-9a-f]{10}\.jpg$/)
  expect(one.filename).not.toBe(two.filename)
  expect(decodeURIComponent(one.url)).toContain(one.filename)
})

it('moves local files to R2 safely, as often as wanted', async () => {
  const photo = await picture(400)
  const plain = await localRecord('stage.jpg', photo)
  const clash = await localRecord('crowd.jpg', photo)
  bucket.objects.set('crowd.jpg', { body: Buffer.from('another picture'), type: 'image/jpeg' })
  const lost = await localRecord('lost.jpg', photo)
  await (await import('node:fs/promises')).rm(path.join(folder, 'lost.jpg'))
  const hero = await payload.create({ collection: 'hero-slides', data: { caption: 'Stage', photo: plain, _status: 'published' } })

  const size = bucket.objects.size
  const dry = await copyToBucket(payload, { dryRun: true })
  expect(dry.done).toHaveLength(2)
  expect(bucket.objects.size).toBe(size)

  const real = await copyToBucket(payload)
  expect(real.done).toHaveLength(2)
  expect(real.problems).toEqual([expect.stringContaining(`${lost} lost.jpg: missing`)])
  expect(bucket.objects.get('stage.jpg')!.body).toEqual(photo)
  // The other file with this name is still there, and the record shows its own picture.
  expect(bucket.objects.get('crowd.jpg')!.body.toString()).toBe('another picture')
  const moved = await payload.findByID({ collection: 'media', id: clash })
  expect(Buffer.from(await (await get(moved.url!)).arrayBuffer())).toEqual(photo)
  expect((await payload.findByID({ collection: 'hero-slides', id: hero.id, depth: 1 })).photo).toMatchObject({ id: plain, filename: 'stage.jpg' })
  expect((await readdir(folder)).sort()).toEqual(['cover.jpg', 'crowd.jpg', 'stage.jpg'])
  expect((await copyToBucket(payload)).done).toEqual([])
})

it('makes missing sizes in the bucket too', async () => {
  const photo = await picture(2400)
  const id = await localRecord('wide.jpg', photo)
  await runSql({ payload } as never, sql`UPDATE media SET width = 2400, height = 1200 WHERE id = ${id}`)
  await copyToBucket(payload)
  const { done } = await createMissingSizes(payload)
  expect(done.filter((line) => line.includes('wide.jpg'))).toHaveLength(IMAGE_SIZES.length)
  const doc = await payload.findByID({ collection: 'media', id })
  expect(bucket.objects.has(doc.sizes!.large!.filename!)).toBe(true)
  expect((await get(doc.sizes!.large!.url!)).status).toBe(200)
  expect((await createMissingSizes(payload)).done).toEqual([])
})
