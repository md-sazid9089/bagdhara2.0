'use client'

import { useState } from 'react'

/** Opens a new payment for the same order. */
export function PayAgain({ token, label }: { token: string; label: string }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const pay = async () => {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(`/api/site/orders/${token}/pay`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      const answer = (await response.json()) as { url?: string; message?: string }
      if (answer.url) return location.assign(answer.url)
      setMessage(answer.message ?? 'The payment page did not open. Try again.')
    } catch {
      setMessage('There is no connection. Your order is safe. Try again.')
    }
    setBusy(false)
  }
  return (
    <div className="tw:!mt-6">
      <button type="button" className="btn" disabled={busy} onClick={() => void pay()}>{busy ? 'Opening the payment page' : label}</button>
      <p className="err tw:!mt-3" role="alert">{message}</p>
    </div>
  )
}
