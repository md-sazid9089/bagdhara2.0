'use client'

import { useState, type FormEvent } from 'react'

import { Field } from '@/components/shared/Field'
import { useJsonForm } from '@/lib/client/form'

export function JoinForm() {
  const { errors, message, sending, send, clearError } = useJsonForm<{ ok: true }>('/api/site/subscribe')
  const [done, setDone] = useState(false)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const answer = await send({ email: data.get('email'), website: data.get('website'), consent: data.get('consent') === 'on' }, event.currentTarget)
    if (answer.ok) setDone(true)
  }
  if (done) return <p className="lede tw:!mt-8" role="status">You are on the list.</p>
  return (
    <form noValidate className="slip tw:!mt-8 tw:!max-w-xl" onSubmit={submit} onInput={(event) => clearError((event.target as HTMLInputElement).name)}>
      <Field name="email" label="Email" error={errors.email} required>{(field) => <input {...field} type="email" autoComplete="email" maxLength={200} />}</Field>
      <div>
        <label className="tw:flex tw:min-h-11 tw:items-center tw:gap-3"><input type="checkbox" name="consent" className="tw:!h-6 tw:!min-h-0 tw:!w-6 tw:flex-none" />Bagdhara may email me about shows and songs.</label>
        <span className="err">{errors.consent}</span>
      </div>
      <div className="trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <button className="btn" disabled={sending}>{sending ? 'Saving' : 'Join'}</button>
      <p className="err" role="alert">{message}</p>
    </form>
  )
}
