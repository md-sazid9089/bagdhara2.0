'use client'

import { Button, toast } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function ResetTwoStep({ id }: { id: number }) {
  const router = useRouter()
  const [asking, setAsking] = useState(false)
  const reset = async () => {
    const response = await fetch(`/api/users/${id}/mfa-reset`, { method: 'POST', credentials: 'same-origin' })
    const answer = (await response.json().catch(() => ({}))) as { errors?: { message: string }[] }
    setAsking(false)
    if (!response.ok) return void toast.error(answer.errors?.[0]?.message ?? 'The reset did not work.')
    toast.success('Reset. This person is signed out and sets up a new app at the next sign-in.')
    router.refresh()
  }
  if (!asking) return <Button buttonStyle="secondary" margin={false} onClick={() => setAsking(true)}>Reset after a lost phone</Button>
  return (
    <div className="bd-actions">
      <span>First make sure that the request really comes from this person. Until they set it up again, only the password protects the account.</span>
      <Button margin={false} onClick={() => void reset()}>Reset</Button>
      <Button buttonStyle="secondary" margin={false} onClick={() => setAsking(false)}>Keep it</Button>
    </div>
  )
}
