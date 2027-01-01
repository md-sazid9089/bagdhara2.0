'use client'

import { Button, toast } from '@payloadcms/ui'
import { useState } from 'react'

export function RetrySchedule({ id, action }: { id: number; action: 'publish' | 'unpublish' }) {
  const [busy, setBusy] = useState(false)
  const [problems, setProblems] = useState<string[]>([])
  const retry = async () => {
    setBusy(true)
    const response = await fetch(`/api/schedules/${id}/retry`, { method: 'POST', credentials: 'same-origin' })
    const answer = (await response.json().catch(() => ({}))) as { problems?: string[] }
    if (response.ok) {
      toast.success(action === 'publish' ? 'Published.' : 'Taken offline.')
      return location.reload()
    }
    setProblems(answer.problems ?? ['This did not work. Try again.'])
    setBusy(false)
  }
  return (
    <>
      {problems.length > 0 && <ul role="alert">{problems.map((problem) => <li key={problem}>{problem}</li>)}</ul>}
      <Button buttonStyle="secondary" margin={false} disabled={busy} onClick={() => void retry()}>{action === 'publish' ? 'Publish now' : 'Take offline now'}</Button>
    </>
  )
}
