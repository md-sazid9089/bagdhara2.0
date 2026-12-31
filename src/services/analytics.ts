import type { Payload } from 'payload'

import type { AnalyticsType } from '@/lib/constants'

/** Records a count. Analytics must never break the action being counted. */
export async function recordEvent(payload: Payload, event: { type: AnalyticsType; path?: string; subject?: string; source?: string }) {
  try {
    await payload.create({ collection: 'analytics-events', data: event, depth: 0 })
  } catch (error) {
    payload.logger.warn({ err: error, type: event.type }, 'Analytics event was not saved')
  }
}
