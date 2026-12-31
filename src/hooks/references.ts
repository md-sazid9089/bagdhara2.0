import { APIError, type CollectionBeforeDeleteHook, type CollectionSlug, type Where } from 'payload'

type Use = { collection: CollectionSlug; fields: string[]; label: string; title: string }

/**
 * Refuses to delete a record that other records still show.
 * Without this the database empties the link and the website quietly loses a photo, a song or a concert.
 */
export const keepWhileUsed =
  (uses: Use[]): CollectionBeforeDeleteHook =>
  async ({ id, req }) => {
    const found = new Map<string, string>()
    for (const { collection, fields, label, title } of uses) {
      const where: Where = { or: fields.map((field) => ({ [field]: { equals: id } })) }
      // The live record and its newest draft can point at different things. Both count.
      for (const draft of [false, true]) {
        const { docs } = await req.payload.find({ collection, where, draft, depth: 0, limit: 3, req })
        for (const doc of docs) found.set(`${collection}:${doc.id}`, `${label} "${String((doc as unknown as Record<string, unknown>)[title] ?? doc.id)}"`)
      }
    }
    if (!found.size) return
    const names = [...found.values()]
    throw new APIError(`This is still used by ${names.slice(0, 5).join(', ')}${names.length > 5 ? ' and others' : ''}. Change that first.`, 409, undefined, true)
  }
