import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook, Payload, PayloadRequest } from 'payload'

import { runSql, sql } from '@/lib/db'

type Request = Pick<PayloadRequest, 'payload' | 'transactionID'>

/**
 * Renews the public content on every server. The row is saved in the same transaction as the change, so a server can
 * never cache the old content under the new version. Adding a row also never waits for another change, as a counter would.
 */
export const expireSiteContent = (req: Request) => runSql(req, sql`INSERT INTO content_changes (created_at, updated_at) VALUES (now(), now())`)

const shared = globalThis as { siteContentVersion?: string }

/** The version of the public content. It is part of the cache key. The count notices changes that were saved out of order. */
export async function contentVersion(payload: Payload): Promise<string> {
  try {
    const [row] = await runSql({ payload }, sql`SELECT COALESCE(max(id), 0) AS newest, count(*) AS amount FROM content_changes`)
    shared.siteContentVersion = `${row?.newest}:${row?.amount}`
  } catch (error) {
    // While the database is away, the last content this server has seen is better than an error page.
    if (!shared.siteContentVersion) throw error
    payload.logger.warn({ err: error }, 'The content version could not be read')
  }
  return shared.siteContentVersion!
}

/** Keeps the table small. The new row comes first, so the shorter table never looks like an earlier version. */
export async function tidyContentChanges(payload: Payload) {
  const [row] = await runSql({ payload }, sql`SELECT count(*) AS amount FROM content_changes`)
  if (Number(row?.amount) < 2000) return
  await runSql({ payload }, sql`WITH added AS (INSERT INTO content_changes (created_at, updated_at) VALUES (now(), now()) RETURNING id) DELETE FROM content_changes WHERE created_at < now() - interval '1 hour' AND EXISTS (SELECT 1 FROM added)`)
}

export const revalidateAfterChange: CollectionAfterChangeHook = async ({ doc, req }) => {
  await expireSiteContent(req)
  return doc
}
export const revalidateAfterDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  await expireSiteContent(req)
  return doc
}
export const revalidateGlobal: GlobalAfterChangeHook = async ({ doc, req }) => {
  await expireSiteContent(req)
  return doc
}
