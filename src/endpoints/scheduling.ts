import type { Endpoint } from 'payload'

import { retrySchedule } from '@/services/scheduling'

export const schedulingEndpoints: Endpoint[] = [
  {
    path: '/schedules/:id/retry',
    method: 'post',
    handler: async (req) => {
      if (!req.user) return Response.json({ problems: ['Sign in first.'] }, { status: 401 })
      const result = await retrySchedule(req.payload, Number(req.routeParams?.id), req.user)
      return Response.json(result.ok ? { ok: true } : { problems: result.problems }, { status: result.ok ? 200 : result.status })
    },
  },
]
