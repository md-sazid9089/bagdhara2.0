import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import config from '@payload-config'
import { getPayload, handleEndpoints, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'

import { runSql, sql } from '@/lib/db'
import { createMissingSizes } from '@/services/media-maintenance'

vi.hoisted(() => {
  process.env.DATABASE_URL += '_media'
  process.env.MEDIA_DIR += '/own'
})
const folder = process.env.MEDIA_DIR!
let payload: Payload
let big: Buffer
beforeAll(async () => {
  payload = await getPayload({ config })
  await mkdir(folder, { recursive: true })
  big = await sharp({ create: { width: 2600, height: 1300, channels: 3, background: '#a1262d' } }).jpeg().toBuffer()
})
afterAll(() => payload?.destroy())

const upload = (name: string, data = big, mimetype = 'image/jpeg') => payload.create({ collection: 'media', data: { alt: name }, file: { name, data, mimetype, size: data.length } })

it('gives files with the same name different names, also next to a leftover file, and remembers the real one', async () => {
  await writeFile(path.join(folder, 'poster.jpg'), 'somebody else')
  const docs = await Promise.all([1, 2, 3, 4].map(() => upload('poster.jpg')))
  expect(new Set(docs.map(({ filename }) => filename)).size).toBe(4)
  for (const doc of docs) {
    expect(doc.filename).toMatch(/^poster-[0-9a-f]{10}\.jpg$/)
    expect(doc).toMatchObject({ originalFilename: 'poster.jpg', width: 2600, height: 1300 })
    expect(doc.sizes?.large).toMatchObject({ width: 2000, height: 1000 })
  }
  expect(await readFile(path.join(folder, 'poster.jpg'), 'utf8')).toBe('somebody else')
  const bangla = await upload('পোস্টার ২০২৭.JPG')
  expect(bangla.originalFilename).toBe('পোস্টার ২০২৭.JPG')
  expect(bangla.filename).toMatch(/-[0-9a-f]{10}\.jpg$/)
})

it('refuses files that are not what they say', async () => {
  await expect(upload('fake.jpg', Buffer.from('<script>alert(1)</script>'))).rejects.toThrow()
  await expect(upload('page.html', Buffer.from('<html></html>'), 'text/html')).rejects.toThrow()
})

it('answers "not found" for a record whose file is gone, and lets browsers keep the others', async () => {
  const doc = await upload('gone.jpg')
  const get = async () => handleEndpoints({ config, request: new Request(`http://localhost:3000/api/media/file/${doc.filename}`) })
  const found = await get()
  expect(found.status).toBe(200)
  expect(found.headers.get('cache-control')).toContain('immutable')
  await found.arrayBuffer()
  await rm(path.join(folder, doc.filename!))
  expect((await get()).status).toBe(404)
})

it('makes missing sizes, first as a dry run, and never touches an original', async () => {
  const old = await upload('old-photo.jpg')
  // As the first build stored it: no 2000 px copy and no dimensions.
  await rm(path.join(folder, old.sizes!.large!.filename!))
  await runSql({ payload } as never, sql`UPDATE media SET sizes_large_filename = NULL, sizes_large_width = NULL, sizes_large_height = NULL, sizes_large_url = NULL, sizes_large_filesize = NULL, sizes_large_mime_type = NULL, width = NULL, height = NULL WHERE id = ${old.id}`)
  const lostThumb = await upload('lost-thumb.jpg')
  await rm(path.join(folder, lostThumb.sizes!.thumb!.filename!))
  const small = await upload('small.jpg', await sharp(big).resize(300).jpeg().toBuffer())
  const original = await readFile(path.join(folder, old.filename!))

  const files = await readdir(folder)
  const dry = await createMissingSizes(payload, { dryRun: true })
  expect(dry.done).toHaveLength(2)
  expect(dry.problems).toEqual([expect.stringContaining('the original file is missing')]) // gone.jpg from above
  expect(await readdir(folder)).toEqual(files)

  const real = await createMissingSizes(payload)
  expect(real.done).toHaveLength(2)
  const fixed = await payload.findByID({ collection: 'media', id: old.id })
  expect(fixed).toMatchObject({ width: 2600, height: 1300, filename: old.filename, originalFilename: 'old-photo.jpg' })
  expect(fixed.sizes?.large).toMatchObject({ width: 2000, height: 1000, url: expect.stringContaining('/api/media/file/') })
  expect(fixed.sizes?.thumb?.filename).toBe(old.sizes?.thumb?.filename)
  expect((await sharp(path.join(folder, fixed.sizes!.large!.filename!)).metadata()).width).toBe(2000)
  expect(await readFile(path.join(folder, old.filename!))).toEqual(original)
  expect((await payload.findByID({ collection: 'media', id: small.id })).sizes?.large?.filename).toBeFalsy()
  expect((await createMissingSizes(payload)).done).toEqual([])
})
