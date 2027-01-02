'use client'

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'

import { useJsonForm } from '@/lib/client/form'
import { gsap, gsapReady, ScrollTrigger } from '@/lib/client/gsap'
import { canAnimate, motionScope } from '@/lib/client/motion'
import { EVENT_TYPES } from '@/lib/constants'
import { dhakaDay } from '@/lib/rules'
import type { SiteContent } from '@/types/content'

import { Blank } from './Blank'
import { closeLetter, openLetter } from './close-letter'
import { Address, ArrivalMark, PocketPaper, Stamp } from './Envelope'

const EVENT_LABELS: Record<(typeof EVENT_TYPES)[number], string> = {
  UNIVERSITY: 'a university event', CONCERT: 'a concert', FESTIVAL: 'a festival', CORPORATE: 'a corporate event', PRIVATE: 'a private event', OTHER: 'something else',
}
/** Stored as written here. The dashboard shows the same words. */
const BUDGETS = ['Under ৳50,000', '৳50,000 to ৳1,00,000', '৳1,00,000 to ৳2,00,000', '৳2,00,000 to ৳5,00,000', 'Above ৳5,00,000', 'Open to discussion']

/** The static showcase has no server. Its pages carry this mark, and the letter then offers a rehearsal of the animation. */
const inShowcase = () => 'showcase' in document.documentElement.dataset
const never = () => () => {}

type Phase = 'writing' | 'closing' | 'closed'
type Props = { copy: SiteContent['copy']['booking']; contact: SiteContent['settings']['contact']; demo: boolean }

export function BookingLetter({ copy, contact, demo }: Props) {
  const { errors, message, failed, sending, send, clearError } = useJsonForm<{ reference: string }>('/api/site/bookings')
  const showcase = useSyncExternalStore(never, inShowcase, () => false)
  const [phase, setPhase] = useState<Phase>('writing')
  /** Only a stored request has a reference. Without one, the closed envelope is a rehearsal. */
  const [reference, setReference] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [today, setToday] = useState<string>()
  const key = useRef('')
  const post = useRef<HTMLFormElement>(null)
  const done = useRef<HTMLDivElement>(null)
  const pocket = useRef<HTMLDivElement>(null)
  /** Where the envelope stood on the screen before the letter left the page. */
  const stood = useRef<number | null>(null)
  // The server page may be cached from yesterday, so today's date is set in the browser.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setToday(dhakaDay(new Date())), [])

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

  // The letter rises once when it comes into view, and the stamp settles when the envelope does. Nothing waits for it.
  useEffect(
    () =>
      motionScope(({ first }) => {
        if (!first) return
        gsap.from('.post .letter', { y: 44, duration: 0.9, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: '.post', start: 'top 88%', once: true } })
        gsap.from('.post .pocket-art', { opacity: 0.35, duration: 0.7, ease: 'power2.out', clearProps: 'opacity', scrollTrigger: { trigger: '.pocket', start: 'top 92%', once: true } })
        gsap.from('.post .postage', { opacity: 0, y: -10, scale: 1.08, duration: 0.6, ease: 'power2.out', clearProps: 'all', scrollTrigger: { trigger: '.postage', start: 'top 92%', once: true } })
      }),
    [],
  )

  // The letter has left the page, so the page is shorter. The envelope stays where the eye is.
  useLayoutEffect(() => {
    if (stood.current === null || !pocket.current) return
    scrollBy({ top: pocket.current.getBoundingClientRect().top - stood.current, behavior: 'instant' })
    stood.current = null
    if (gsapReady()) ScrollTrigger.refresh()
    if (phase !== 'closed' || !done.current) return
    done.current.focus({ preventScroll: true })
    const { top } = done.current.getBoundingClientRect()
    if (top < 96 || top > innerHeight * 0.7) scrollBy({ top: top - 110, behavior: canAnimate() ? 'smooth' : 'instant' })
  }, [phase])

  const close = async (stored: string | null) => {
    setReference(stored)
    setPhase('closing')
    // One frame, so that the folds are set up before they move.
    await new Promise(requestAnimationFrame)
    if (canAnimate() && post.current) await closeLetter(post.current)
    stood.current = pocket.current?.getBoundingClientRect().top ?? null
    setPhase('closed')
  }
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (phase !== 'writing') return
    // The same key is sent again on a retry, so one request is never stored twice.
    key.current ||= crypto.randomUUID()
    const body = { ...Object.fromEntries(new FormData(event.currentTarget)), submissionKey: key.current }
    const answer = await send(body, event.currentTarget)
    if (answer.ok) await close(answer.data.reference)
  }
  const again = () => {
    const form = post.current!
    // After a rehearsal the words are still there, because nothing was sent.
    if (reference) {
      key.current = ''
      form.reset()
      setName('')
    }
    openLetter(form)
    setReference(null)
    setPhase('writing')
    requestAnimationFrame(() => {
      if (gsapReady()) ScrollTrigger.refresh()
      form.querySelector<HTMLInputElement>('[name=fullName]')!.focus({ preventScroll: true })
      form.scrollIntoView({ block: 'start', behavior: canAnimate() ? 'smooth' : 'instant' })
    })
  }

  const contacts = [
    contact.phone && { label: 'Phone', text: contact.phone, href: `tel:${contact.phone.replace(/[^\d+]/g, '')}` },
    contact.whatsapp && { label: 'WhatsApp', text: contact.whatsapp, href: `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}` },
    contact.email && { label: 'Email', text: contact.email, href: `mailto:${contact.email}` },
  ].filter((entry) => entry !== null && entry !== '')

  return (
    <form id="bookform" className={`post ${phase}`} noValidate ref={post} onSubmit={submit} onInput={(event) => clearError((event.target as HTMLInputElement).name)}>
      {phase === 'closed' && (
        <div className="arrived" ref={done} tabIndex={-1} role="status">
          {reference ? (
            <>
              <h3 lang="bn">চিঠি পৌঁছে গেছে!</h3>
              <p>Your invitation has been received.<br />Our team will get in touch with you.</p>
              <p className="arrived-ref">Your reference is <b>{reference}</b>. {demo && 'This is a test request. It is only stored in the dashboard of this copy of the site.'}</p>
            </>
          ) : (
            <>
              <h3>That was only a preview</h3>
              <p>No booking was sent or saved. On the finished site, the confirmation appears here.</p>
            </>
          )}
          <button type="button" className="again" onClick={again}>{reference ? 'Write another invitation' : 'Back to the letter'}</button>
        </div>
      )}
      <div className="above">
        <div className="envelope-back" aria-hidden="true" />
        <div className="flap" aria-hidden="true"><i /></div>

        <div className="slot" inert={phase !== 'writing'}>
          <div className="letter">
            <div className="folds">
              <div className="fold fold-1">
                <h2><span lang="bn">{copy.bn}</span> <span className="in-english">{copy.en}</span></h2>
                {copy.lede && <p className="letter-note">{copy.lede}</p>}
                <p className="letter-note">We need your name, phone and city. The rest is optional.</p>
                <p className="dear" lang="bn">প্রিয় বাগধারা,</p>
                <div className="line">
                  My name is <Blank name="fullName" label="Full name" size="w-name" error={errors.fullName} required>{(field) => <input {...field} autoComplete="name" maxLength={120} onChange={(event) => setName(event.target.value)} />}</Blank>{' '}
                  and I am writing on behalf of <Blank name="organization" label="Organization" size="w-name" error={errors.organization} stop=".">{(field) => <input {...field} autoComplete="organization" maxLength={160} />}</Blank>
                </div>
                <div className="line">
                  We are organizing <Blank name="eventType" label="Event type" size="w-type" error={errors.eventType}>
                    {(field) => <select {...field} defaultValue=""><option value="">Choose</option>{EVENT_TYPES.map((type) => <option key={type} value={type}>{EVENT_LABELS[type]}</option>)}</select>}
                  </Blank>{' '}
                  in <Blank name="city" label="City" size="w-city" error={errors.city} required stop=",">{(field) => <input {...field} autoComplete="address-level2" maxLength={120} />}</Blank>{' '}
                  at <Blank name="venue" label="Venue" size="w-venue" error={errors.venue} stop=",">{(field) => <input {...field} maxLength={200} />}</Blank>{' '}
                  and we would love to have you there.
                </div>
              </div>
              <div className="fold fold-2">
                <div className="line">
                  We have <Blank name="proposedDate" label="Event date" size="w-date" error={errors.proposedDate}>{(field) => <input {...field} type="date" min={today} />}</Blank>{' '}
                  in mind. If you are unavailable that day, <Blank name="alternativeDate" label="Alternative date" size="w-date" error={errors.alternativeDate}>{(field) => <input {...field} type="date" min={today} />}</Blank>{' '}
                  works too.
                </div>
                <div className="line">
                  We expect approximately <Blank name="audience" label="Audience size" size="w-size" error={errors.audience}>{(field) => <input {...field} inputMode="numeric" maxLength={7} autoComplete="off" />}</Blank>{' '}
                  people, and our budget{'\u00a0'}is <Blank name="budgetRange" label="Budget range" size="w-budget" error={errors.budgetRange} stop=".">
                    {(field) => <select {...field} defaultValue=""><option value="">Choose</option>{BUDGETS.map((range) => <option key={range}>{range}</option>)}</select>}
                  </Blank>
                </div>
                <div className="line">
                  You can reach me at <Blank name="phone" label="Phone number" size="w-phone" error={errors.phone} required>{(field) => <input {...field} type="tel" autoComplete="tel" maxLength={40} />}</Blank>{' '}
                  or <Blank name="email" label="Email address" size="w-email" error={errors.email} stop=".">{(field) => <input {...field} type="email" autoComplete="email" maxLength={200} />}</Blank>
                </div>
              </div>
            </div>
            <div className="fold fold-3">
              <label className="line" htmlFor="letter-more">Anything else we should know?</label>
              <textarea id="letter-more" className="ink ruled" name="requirements" rows={3} maxLength={3000} aria-describedby={errors.requirements ? 'letter-more-error' : undefined} aria-invalid={errors.requirements ? true : undefined} />
              {errors.requirements && <span className="err" id="letter-more-error">{errors.requirements}</span>}
              <div className="closing-words">
                {contacts.length > 0 && (
                  <dl className="direct">
                    {contacts.map(({ label, text, href }) => <div key={label}><dt>{label}</dt><dd><a href={href} {...(label === 'WhatsApp' && { target: '_blank', rel: 'noopener' })}>{text}</a></dd></div>)}
                  </dl>
                )}
                <div className="signature" aria-hidden="true">
                  <span lang="bn">বিনীত,</span>
                  <b className="signed">{name.trim()}</b>
                </div>
              </div>
              <div className="trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            </div>
          </div>
        </div>

      </div>
      <div className="pocket" ref={pocket}>
        <PocketPaper />
        <div className="pocket-print"><Address /><Stamp /></div>
        <div className="post-actions" inert={phase !== 'writing'}>
          <p className="post-message" role="alert">{failed || Object.keys(errors).length > 0 ? message : ''}</p>
          <button className="post-send" disabled={sending || phase !== 'writing'}>
            {sending ? <><span lang="bn">পাঠানো হচ্ছে</span> <i>·</i> Sending</> : failed && !showcase ? <><span lang="bn">আবার পাঠান</span> <i>·</i> Try again</> : <><span lang="bn">চিঠি পাঠান</span> <i>·</i> Send invitation</>}
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17M13 5l7 7-7 7" /></svg>
          </button>
          {showcase && (
            <p className="rehearse">This preview of the website cannot send bookings. <button type="button" onClick={() => void close(null)}>Preview animation</button></p>
          )}
        </div>
        <ArrivalMark rehearsal={!reference} />
      </div>
    </form>
  )
}
