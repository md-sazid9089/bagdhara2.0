import { sql } from '@payloadcms/db-postgres'
import { commitTransaction, createLocalReq, initTransaction, killTransaction, type Payload, type PayloadRequest } from 'payload'

type SQL = ReturnType<typeof sql>
type Executor = { execute: (query: SQL) => Promise<{ rows: Record<string, unknown>[] }> }

export { sql }

/** Runs raw SQL inside the request's transaction when there is one. */
export async function runSql(req: Pick<PayloadRequest, 'payload' | 'transactionID'>, query: SQL) {
  const db = req.payload.db as unknown as { drizzle: Executor; sessions: Record<string, { db: Executor }> }
  const id = await req.transactionID
  const executor = (id !== undefined && db.sessions[String(id)]?.db) || db.drizzle
  return (await executor.execute(query)).rows
}

/** Everything inside `work` is saved together, or not at all. */
export async function transaction<T>(payload: Payload, work: (req: PayloadRequest) => Promise<T>): Promise<T> {
  const req = await createLocalReq({}, payload)
  await initTransaction(req)
  try {
    const result = await work(req)
    await commitTransaction(req)
    return result
  } catch (error) {
    await killTransaction(req)
    throw error
  }
}
