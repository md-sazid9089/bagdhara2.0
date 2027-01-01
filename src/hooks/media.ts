import { access } from 'node:fs/promises'
import path from 'node:path'

import { APIError } from 'payload'
import type { CollectionBeforeChangeHook, CollectionBeforeOperationHook, PayloadRequest } from 'payload'

import { bundledMedia } from '@/lib/bundled-media'
import { r2Configured, uploadsPossible } from '@/lib/env'
import { MEDIA_DIR, originalName, uniqueName } from '@/lib/media-names'

/** No two uploads share a name, whatever lies in the folder, the bucket or the database. */
export const giveUniqueName: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if ((operation !== 'create' && operation !== 'update') || !req.file?.name) return args
  // The seed has no user. Its pictures are part of the code and are served from there.
  if (!uploadsPossible && req.user) throw new APIError('Files cannot be added here, because no file storage is connected yet.', 400, undefined, true)
  // A browser that uploads straight to R2 was given the unique name together with its upload address.
  const named = Boolean((req.file as { clientUploadContext?: unknown }).clientUploadContext)
  req.context.originalFilename = named ? originalName(req.file.name) : path.basename(req.file.name)
  if (!named) req.file.name = uniqueName(req.file.name)
  return args
}

export const keepOriginalName: CollectionBeforeChangeHook = ({ data, req }) => {
  if (typeof req.context.originalFilename === 'string') {
    data.originalFilename = req.context.originalFilename
    delete req.context.originalFilename
  }
  return data
}

/** A record whose file is gone answers "not found" instead of a server error. */
export const answerMissingFile = async (_req: PayloadRequest, { params }: { params: { filename: string } }): Promise<Response> => {
  if (r2Configured) return undefined as never // the storage plugin answers
  const bundled = uploadsPossible ? undefined : bundledMedia(params.filename)
  if (bundled) return new Response(null, { status: 307, headers: { Location: bundled, 'Cache-Control': 'private, max-age=3600' } })
  const folder = path.resolve(MEDIA_DIR)
  const file = path.resolve(folder, params.filename)
  if (!file.startsWith(folder + path.sep)) return new Response(null, { status: 404 })
  return access(file).then(() => undefined as never, () => Response.json({ message: 'This file is missing.' }, { status: 404, headers: { 'Cache-Control': 'no-store' } }))
}
