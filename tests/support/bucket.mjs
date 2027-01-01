/** A stand-in for an S3 bucket, kept in memory. It honours "If-None-Match: *" like R2 does. For tests only. */
import { createServer } from 'node:http'

export function startBucket(port) {
  const objects = new Map()
  const server = createServer(async (request, response) => {
    const key = decodeURIComponent(new URL(request.url, 'http://x').pathname).split('/').slice(2).join('/')
    const found = objects.get(key)
    if (request.method === 'PUT') {
      const chunks = []
      for await (const chunk of request) chunks.push(chunk)
      if (found && request.headers['if-none-match'] === '*') return response.writeHead(412).end()
      let body = Buffer.concat(chunks)
      // The SDK may send the body in signed chunks: size in hex, the bytes, and a trailer.
      if (/aws-chunked/.test(request.headers['content-encoding'] ?? '') || /STREAMING/.test(request.headers['x-amz-content-sha256'] ?? '')) {
        const parts = []
        for (let at = 0; ;) {
          const end = body.indexOf('\r\n', at)
          const size = parseInt(body.subarray(at, end).toString(), 16)
          if (!size) break
          parts.push(body.subarray(end + 2, end + 2 + size))
          at = end + 2 + size + 2
        }
        body = Buffer.concat(parts)
      }
      objects.set(key, { body, type: request.headers['content-type'] })
      return response.writeHead(200, { ETag: '"x"' }).end()
    }
    if (request.method === 'DELETE') { objects.delete(key); return response.writeHead(204).end() }
    if (!found) return response.writeHead(404, { 'Content-Type': 'application/xml' }).end(request.method === 'HEAD' ? undefined : '<Error><Code>NoSuchKey</Code></Error>')
    response.writeHead(200, { 'Content-Type': found.type ?? '', 'Content-Length': found.body.length, ETag: '"x"' })
    response.end(request.method === 'HEAD' ? undefined : found.body)
  })
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({ objects, close: () => new Promise((done) => { server.closeAllConnections(); server.close(done) }) })))
}
