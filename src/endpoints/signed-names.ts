import type { Config } from 'payload'

import { uniqueName } from '@/lib/media-names'

/** Gives an upload that goes from the browser straight to R2 its unique name, before the upload address is signed. */
export const uniqueSignedNames = (config: Config): Config => ({
  ...config,
  endpoints: config.endpoints?.map((endpoint) =>
    !endpoint.path.startsWith('/storage-s3-generate-signed-url') ? endpoint : {
      ...endpoint,
      handler: async (req) => {
        const body = (await req.json?.()) as { filename?: unknown } | undefined
        if (body && typeof body.filename === 'string') body.filename = uniqueName(body.filename)
        req.json = async () => body
        return endpoint.handler(req)
      },
    }),
})
