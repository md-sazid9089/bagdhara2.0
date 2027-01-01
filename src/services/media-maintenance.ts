import { randomUUID } from 'node:crypto'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import type { Payload } from 'payload'
import sharp from 'sharp'

import { env, r2Configured } from '@/lib/env'
import { IMAGE_SIZES, MEDIA_DIR } from '@/lib/media-names'
import type { Media } from '@/types/payload'

/** Where files live. `write` refuses to replace a file, so maintenance can never destroy one. */
type Store = { size: (key: string) => Promise<number | null>; read: (key: string) => Promise<Buffer>; write: (key: string, body: Buffer, type: string) => Promise<void> }

const localStore = (folder = MEDIA_DIR): Store => {
  const at = (key: string) => path.join(folder, path.basename(key))
  return {
    size: (key) => stat(at(key)).then(({ size }) => size, (error) => { if (error.code === 'ENOENT') return null; throw error }),
    read: (key) => readFile(at(key)),
    write: async (key, body) => { await mkdir(folder, { recursive: true }); await writeFile(at(key), body, { flag: 'wx' }) },
  }
}
const bucketStore = (): Store => {
  const client = new S3Client({ endpoint: env.R2_ENDPOINT, region: 'auto', credentials: { accessKeyId: env.R2_ACCESS_KEY_ID!, secretAccessKey: env.R2_SECRET_ACCESS_KEY! } })
  const Bucket = env.R2_BUCKET!
  return {
    size: (Key) => client.send(new HeadObjectCommand({ Bucket, Key })).then(({ ContentLength }) => ContentLength ?? 0, (error) => { if (error.$metadata?.httpStatusCode === 404) return null; throw error }),
    read: async (Key) => Buffer.from(await (await client.send(new GetObjectCommand({ Bucket, Key }))).Body!.transformToByteArray()),
    write: async (Key, Body, ContentType) => void (await client.send(new PutObjectCommand({ Bucket, Key, Body, ContentType, IfNoneMatch: '*' }))),
  }
}

type Stored = Media & { prefix?: string | null; _objectKey?: string | null }
/** The same address that the storage plugin builds from a record. */
const keyOf = (doc: Pick<Stored, 'prefix' | '_objectKey'>, name: string) => [doc.prefix, doc._objectKey, name].filter(Boolean).join('/')
type SizeName = (typeof IMAGE_SIZES)[number]['name']

async function* allMedia(payload: Payload) {
  for (let after = 0; ;) {
    const { docs } = await payload.find({ collection: 'media', where: { id: { greater_than: after } }, sort: 'id', limit: 50, depth: 0, showHiddenFields: true })
    if (!docs.length) return
    for (const doc of docs) yield doc as Stored
    after = docs.at(-1)!.id
  }
}

export type Report = { checked: number; done: string[]; problems: string[] }

/** Makes picture sizes that are missing, for example for photos from before a size was added. Originals are only read. */
export async function createMissingSizes(payload: Payload, { dryRun = false } = {}): Promise<Report> {
  const store = r2Configured ? bucketStore() : localStore()
  const report: Report = { checked: 0, done: [], problems: [] }
  for await (const doc of allMedia(payload)) {
    if (!doc.mimeType?.startsWith('image/') || !doc.filename) continue
    report.checked++
    try {
      if ((await store.size(keyOf(doc, doc.filename))) === null) {
        report.problems.push(`${doc.id} ${doc.filename}: the original file is missing`)
        continue
      }
      const missing: (typeof IMAGE_SIZES)[number][] = []
      for (const size of IMAGE_SIZES) {
        const name = doc.sizes?.[size.name]?.filename
        if (doc.width && doc.width <= size.width && !name) continue
        if (!name || (await store.size(keyOf(doc, name))) === null) missing.push(size)
      }
      if (!missing.length && doc.width) continue
      const original = await store.read(keyOf(doc, doc.filename))
      const { width = 0, height = 0, pages = 1, orientation = 1 } = await sharp(original).metadata()
      const [realWidth, realHeight] = orientation >= 5 ? [height, width] : [width, height]
      const sizes: Partial<Record<SizeName, object>> = {}
      for (const size of missing) {
        if (pages > 1 || realWidth <= size.width) continue
        const { data, info } = await sharp(original).rotate().resize({ width: size.width }).toBuffer({ resolveWithObject: true })
        const recorded = doc.sizes?.[size.name]?.filename
        const { name, ext } = path.parse(doc.filename)
        const plain = `${name}-${info.width}x${info.height}${ext}`
        const filename = recorded ?? ((await store.size(keyOf(doc, plain))) === null ? plain : `${name}-${randomUUID().slice(0, 8)}-${info.width}x${info.height}${ext}`)
        if (!dryRun) await store.write(keyOf(doc, filename), data, doc.mimeType)
        sizes[size.name] = { filename, width: info.width, height: info.height, filesize: info.size, mimeType: doc.mimeType }
        report.done.push(`${doc.id} ${doc.filename}: ${size.name} ${info.width}x${info.height}, ${Math.round(info.size / 1024)} KB`)
      }
      if (dryRun || (!Object.keys(sizes).length && doc.width)) continue
      await payload.update({ collection: 'media', id: doc.id, depth: 0, data: { ...(Object.keys(sizes).length && { sizes: { ...doc.sizes, ...sizes } }), ...(!doc.width && { width: realWidth, height: realHeight }) } as never })
    } catch (error) {
      report.problems.push(`${doc.id} ${doc.filename}: ${(error as Error).message}`)
    }
  }
  return report
}

/**
 * Copies ./media to the bucket. Records keep their IDs, so every page and product keeps its pictures.
 * It can stop and start again at any point: files that are already there are skipped, and nothing is replaced or deleted.
 */
export async function copyToBucket(payload: Payload, { dryRun = false, folder = MEDIA_DIR } = {}): Promise<Report> {
  if (!r2Configured) throw new Error('Set the four R2_* variables first.')
  const local = localStore(folder)
  const bucket = bucketStore()
  const report: Report = { checked: 0, done: [], problems: [] }
  for await (const doc of allMedia(payload)) {
    if (!doc.filename) continue
    report.checked++
    try {
      const names = [[doc.filename, doc.mimeType], ...IMAGE_SIZES.map(({ name }) => [doc.sizes?.[name]?.filename, doc.sizes?.[name]?.mimeType])].filter((entry): entry is [string, string] => Boolean(entry[0]))
      const files = await Promise.all(names.map(async ([name, type]) => ({ name, type, here: await local.size(name), there: await bucket.size(keyOf(doc, name)) })))
      const lost = files.filter(({ here, there }) => here === null && there === null)
      if (lost.length) report.problems.push(...lost.map(({ name }) => `${doc.id} ${name}: missing in ${folder} and in the bucket`))
      const waiting = files.filter(({ here, there }) => here !== null && here !== there)
      if (!waiting.length) continue

      // Another file already has this name in the bucket. This record then gets a folder of its own.
      const taken = waiting.some(({ there }) => there !== null)
      const target = taken ? { prefix: doc.prefix, _objectKey: randomUUID() } : doc
      for (const { name, type, here } of taken ? files.filter((file) => file.here !== null) : waiting) {
        if (!dryRun) {
          const key = keyOf(target, name)
          await bucket.write(key, await local.read(name), type)
          if ((await bucket.size(key)) !== here) throw new Error(`${name} did not arrive complete`)
        }
        report.done.push(`${doc.id} ${name}${taken ? ' (own folder, the name was taken)' : ''}`)
      }
      if (taken && !dryRun) await payload.update({ collection: 'media', id: doc.id, depth: 0, data: { _objectKey: target._objectKey } as never })
    } catch (error) {
      report.problems.push(`${doc.id} ${doc.filename}: ${(error as Error).message}`)
    }
  }
  return report
}
