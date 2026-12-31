'use client'

import { Button, toast } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function ConvertButton({ id, confirmed }: { id: number; confirmed: boolean }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  if (!confirmed) return <p className="bd-empty">When the status is Confirmed and saved, you can create the concert here.</p>
  const convert = async () => {
    setBusy(true)
    try {
      const response = await fetch(`/api/booking-requests/${id}/convert`, { method: 'POST', credentials: 'same-origin' })
      const result = (await response.json()) as { concertId?: number; message?: string }
      if (!response.ok || !result.concertId) throw new Error(result.message)
      toast.success('Concert created as a draft. It is not public yet.')
      router.push(`/admin/collections/concerts/${result.concertId}`)
    } catch (error) {
      toast.error((error as Error).message || 'The concert could not be created.')
      setBusy(false)
    }
  }
  return <Button buttonStyle="secondary" disabled={busy} onClick={() => void convert()}>Create concert from this booking</Button>
}
