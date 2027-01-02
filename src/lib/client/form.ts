import { useRef, useState } from 'react'

type Answer<T> = { ok: true; data: T } | { ok: false }

/** Sends a form as JSON and keeps the messages next to their fields. */
export function useJsonForm<T>(url: string) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  /** The request itself failed, and no field is to blame. Sending the same words again can work. */
  const [failed, setFailed] = useState(false)
  const busy = useRef(false)

  const send = async (body: object, form: HTMLFormElement): Promise<Answer<T>> => {
    if (busy.current) return { ok: false }
    busy.current = true
    setSending(true)
    setErrors({})
    setMessage('')
    setFailed(false)
    try {
      const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = (await response.json().catch(() => ({}))) as T & { message?: string; errors?: Record<string, string> }
      if (response.ok) return { ok: true, data }
      const found = data.errors ?? {}
      setErrors(found)
      setFailed(!Object.keys(found).length)
      setMessage(data.message ?? 'Something went wrong. Please try again.')
      const first = [...form.elements].find((field) => (field as HTMLInputElement).name in found)
      if (first instanceof HTMLElement) requestAnimationFrame(() => first.focus())
      return { ok: false }
    } catch {
      setFailed(true)
      setMessage('You seem to be offline. Nothing was sent. Please try again.')
      return { ok: false }
    } finally {
      busy.current = false
      setSending(false)
    }
  }
  const clearError = (name: string) => setErrors((current) => { if (!(name in current)) return current; const next = { ...current }; delete next[name]; return next })
  return { errors, message, failed, sending, send, clearError }
}
