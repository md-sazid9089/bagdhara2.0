'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'

import { Field } from '@/components/shared/Field'
import { useJsonForm } from '@/lib/client/form'
import { gsap } from '@/lib/client/gsap'
import { canAnimate } from '@/lib/client/motion'
import { EVENT_TYPES } from '@/lib/constants'
import { dhakaDay } from '@/lib/rules'

const EVENT_LABELS: Record<(typeof EVENT_TYPES)[number], string> = {
  UNIVERSITY: 'University event', CONCERT: 'Concert', FESTIVAL: 'Festival', CORPORATE: 'Corporate event', PRIVATE: 'Private event', OTHER: 'Something else',
}

export function BookingForm({ demo }: { demo: boolean }) {
  const { errors, message, sending, send, clearError } = useJsonForm<{ reference: string }>('/api/site/bookings')
  const [reference, setReference] = useState<string | null>(null)
  const [today, setToday] = useState<string>()
  const key = useRef('')
  const form = useRef<HTMLFormElement>(null)
  const done = useRef<HTMLDivElement>(null)
  // The server page may be cached from yesterday, so today's date is set in the browser.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setToday(dhakaDay(new Date())), [])
  useEffect(() => { if (reference) done.current?.focus() }, [reference])

  // Keeps the focused field above the phone keyboard.
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const onResize = () => {
      const field = document.activeElement
      if (viewport.scale > 1.01 || !field?.matches('input:not([type=radio]),textarea,select')) return
      const box = field.getBoundingClientRect()
      if (box.bottom > viewport.offsetTop + viewport.height - 12 || box.top < viewport.offsetTop + 76) field.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
    viewport.addEventListener('resize', onResize)
    return () => viewport.removeEventListener('resize', onResize)
  }, [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // The same key is sent again on a retry, so one request is never stored twice.
    key.current ||= crypto.randomUUID()
    const body = { ...Object.fromEntries(new FormData(event.currentTarget)), submissionKey: key.current }
    const answer = await send(body, event.currentTarget)
    if (answer.ok) setReference(answer.data.reference)
  }
  const magnet = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!canAnimate() || event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    gsap.to(event.currentTarget, { x: (event.clientX - box.left - box.width / 2) * 0.22, y: (event.clientY - box.top - box.height / 2) * 0.32, duration: 0.4, ease: 'power3.out', overwrite: 'auto' })
  }

  if (reference) {
    return (
      <div className="slip sent" ref={done} tabIndex={-1} role="status">
        <h3>We have your request</h3>
        <p>Your reference is <b>{reference}</b>. {demo ? 'This is a test request. It is only stored in the dashboard of this copy of the site.' : 'The band will reply by phone or email.'}</p>
        <button type="button" className="btn" onClick={() => { key.current = ''; setReference(null) }}>Send another</button>
      </div>
    )
  }
  return (
    <form id="bookform" className="slip" noValidate ref={form} onSubmit={submit} onInput={(event) => clearError((event.target as HTMLInputElement).name)}>
      <p className="needed">We need your name, phone and city. The rest is optional.</p>
      <div className="two">
        <Field name="fullName" label="Your name" error={errors.fullName} required>{(field) => <input {...field} autoComplete="name" maxLength={120} />}</Field>
        <Field name="organization" label="Organization" error={errors.organization}>{(field) => <input {...field} autoComplete="organization" maxLength={160} />}</Field>
        <Field name="phone" label="Phone" error={errors.phone} required>{(field) => <input {...field} type="tel" autoComplete="tel" maxLength={40} />}</Field>
        <Field name="email" label="Email" error={errors.email}>{(field) => <input {...field} type="email" autoComplete="email" maxLength={200} />}</Field>
        <Field name="proposedDate" label="Date" error={errors.proposedDate}>{(field) => <input {...field} type="date" min={today} />}</Field>
        <Field name="alternativeDate" label="Another date" error={errors.alternativeDate}>{(field) => <input {...field} type="date" min={today} />}</Field>
        <Field name="city" label="City" error={errors.city} required>{(field) => <input {...field} autoComplete="address-level2" maxLength={120} />}</Field>
        <Field name="venue" label="Venue" error={errors.venue}>{(field) => <input {...field} maxLength={200} />}</Field>
        <Field name="eventType" label="Event type" error={errors.eventType}>
          {(field) => <select {...field} defaultValue=""><option value="">Choose</option>{EVENT_TYPES.map((type) => <option key={type} value={type}>{EVENT_LABELS[type]}</option>)}</select>}
        </Field>
        <Field name="audience" label="Expected audience" error={errors.audience}>{(field) => <input {...field} inputMode="numeric" maxLength={7} />}</Field>
      </div>
      <Field name="budgetRange" label="Budget range" error={errors.budgetRange}>{(field) => <input {...field} maxLength={80} />}</Field>
      <Field name="requirements" label="Anything else?" error={errors.requirements}>{(field) => <textarea {...field} rows={2} maxLength={3000} />}</Field>
      <div className="trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="send">
        <button className="btn mag big-cta" disabled={sending} onPointerMove={magnet} onPointerLeave={(event) => { if (canAnimate()) gsap.to(event.currentTarget, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1,.45)', overwrite: 'auto' }) }}>{sending ? 'Sending' : 'Send booking'}</button>
        <p className="msg err" role="alert">{message}</p>
      </div>
    </form>
  )
}
