'use client'

import Link from 'next/link'
import { useLayoutEffect, useRef, useState } from 'react'

import { Heading } from '@/components/shared/Heading'
import type { ModalHandle } from '@/components/shared/Modal'
import { Flip, gsap, gsapReady, ScrollTrigger, withGsap } from '@/lib/client/gsap'
import { canAnimate, motion } from '@/lib/client/motion'
import { track } from '@/lib/client/track'
import { dateParts } from '@/lib/rules'
import type { Concert, SiteContent } from '@/types/content'

import { TicketPreview } from './TicketPreview'

const FILTERS = [['all', 'All'], ['bd', 'Bangladesh'], ['abroad', 'Abroad']] as const
type Filter = (typeof FILTERS)[number][0]

export const concertDate = (date: string) => {
  const { day, month, year } = dateParts(date)
  return `${Number(day)} ${month} ${year}`
}
const NOTES: Partial<Record<Concert['status'], string>> = { SOLD_OUT: 'Sold out', POSTPONED: 'Postponed', CANCELLED: 'Cancelled', COMPLETED: 'Played' }

const serial = (number: number) => String(number).padStart(2, '0').replace(/\d/g, (digit) => '০১২৩৪৫৬৭৮৯'[Number(digit)]!)

/** A small railway ticket: a numbered stub, a perforation and the destination. */
const Ticket = ({ number, city }: { number: number; city: string }) => (
  <>
    <span className="tix-stub" lang="bn" aria-hidden="true">{serial(number)}</span>
    <span className="tix-main">
      <span>Tickets<span className="sr"> for {city}</span></span>
      <svg className="tix-go" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 12.5l9-9M5.5 3.5h7v7" /></svg>
    </span>
  </>
)

function Seats({ concert, number, past, onPreview }: { concert: Concert; number: number; past: boolean; onPreview: (concert: Concert) => void }) {
  if (past) return <p className="seats">{concert.status === 'CANCELLED' ? 'Cancelled' : 'Played'}</p>
  const note = NOTES[concert.status]
  if (note) return <p className={`seats ${concert.status === 'SOLD_OUT' ? '' : 'off'}`}>{note}</p>
  const label = <Ticket number={number} city={concert.city.en} />
  if (concert.ticketUrl) {
    return <a className="tix" href={concert.ticketUrl} target="_blank" rel="noopener" onClick={() => track('ticket_click', `${concert.city.en}, ${concertDate(concert.date)}`)}>{label}</a>
  }
  if (concert.isSample) return <button type="button" className="tix" onClick={() => onPreview(concert)}>{label}</button>
  return <p className="seats">Tickets soon</p>
}

function Show({ concert, number, hidden = false, past = false, onPreview }: { concert: Concert; number: number; hidden?: boolean; past?: boolean; onPreview: (concert: Concert) => void }) {
  const { day, month, year } = dateParts(concert.date)
  return (
    <li className={`show${hidden ? ' hide' : ''}${concert.status === 'CANCELLED' ? ' cancelled' : ''}`} data-k={concert.region} data-flip-id={concert.id}>
      <p className="date"><b className="d">{day}</b>{month}{past && ` ${year}`}</p>
      <h3>{concert.city.en} {concert.city.bn && <span lang="bn">{concert.city.bn}</span>}</h3>
      <p className="where">
        {concert.venue}<br />
        <a className="map" href={concert.mapUrl} target="_blank" rel="noopener">View on map<span className="sr"> for {concert.city.en}</span></a>
      </p>
      <Seats concert={concert} number={number} past={past} onPreview={onPreview} />
    </li>
  )
}

export function Tour({ upcoming, previous, copy }: { upcoming: Concert[]; previous: Concert[]; copy: SiteContent['copy']['tour'] }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [preview, setPreview] = useState<Concert | null>(null)
  const ticket = useRef<ModalHandle>(null)
  const root = useRef<HTMLElement>(null)
  const pill = useRef<HTMLElement>(null)
  const pillPlaced = useRef(false)
  const flip = useRef<Flip.FlipState | null>(null)
  const matches = (concert: Concert) => filter === 'all' || concert.region === filter
  const shown = upcoming.filter(matches)
  const years = [...new Set(upcoming.map((concert) => dateParts(concert.date).year))].join(' and ')

  const choose = (next: Filter) => {
    if (next === filter) return
    const rows = root.current!.querySelectorAll('.show')
    if (gsapReady()) Flip.killFlipsOf(rows, true)
    flip.current = canAnimate() ? Flip.getState(rows) : null
    setFilter(next)
  }

  useLayoutEffect(() => withGsap(() => {
    const place = () => {
      const button = root.current?.querySelector<HTMLElement>('.tabs [aria-pressed=true]')
      if (!button) return
      const box = { x: button.offsetLeft, width: button.offsetWidth }
      if (pillPlaced.current && !motion.reduced) gsap.to(pill.current, { ...box, duration: 0.45, ease: 'power3.out', overwrite: 'auto' })
      else gsap.set(pill.current, box)
    }
    place()
    pillPlaced.current = true
    void document.fonts.ready.then(place)
    addEventListener('resize', place)

    if (flip.current) {
      const rows = root.current!.querySelectorAll('.show')
      Flip.from(flip.current, {
        duration: 0.55, ease: 'power3.inOut', absolute: true,
        onEnter: (items) => gsap.fromTo(items, { opacity: 0 }, { opacity: 1, duration: 0.3 }),
        onLeave: (items) => gsap.to(items, { opacity: 0, duration: 0.2 }),
        onComplete() { gsap.set(rows, { clearProps: 'all' }); ScrollTrigger.refresh() },
      })
      flip.current = null
    } else ScrollTrigger.refresh()
    return () => removeEventListener('resize', place)
  }), [filter])

  const onPreview = (concert: Concert) => { setPreview(concert); ticket.current?.show() }

  return (
    <section className="sec tour" id="tour" ref={root}>
      <div className="top">
        <Heading en={copy.en} bn={copy.bn} />
        {upcoming.length > 0 && (
          <div className="tabs" role="group" aria-label="Filter shows">
            <i aria-hidden="true" ref={pill} />
            {FILTERS.map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => choose(key)}>{label}</button>)}
          </div>
        )}
      </div>
      {upcoming.some((concert) => concert.isSample) && <p className="sample"><b>Sample timetable.</b> {copy.sampleNote}</p>}
      <p className="sr" aria-live="polite">{filter !== 'all' && `${shown.length} shows`}</p>
      {upcoming.length > 0 ? (
        <div className="table">
          <div className="thead" aria-hidden="true"><span>Date, {years}</span><span>City</span><span>Venue</span><span>Seats</span></div>
          <ul className="shows">{upcoming.map((concert, i) => <Show key={concert.id} concert={concert} number={i + 1} hidden={!matches(concert)} onPreview={onPreview} />)}</ul>
          {!shown.length && <p className="none">No shows here right now.</p>}
        </div>
      ) : (
        <div className="none">
          <p>No shows are announced right now.</p>
          <Link className="btn" href="/join">Hear about new shows</Link>
        </div>
      )}
      {previous.length > 0 && (
        <details className="past" onToggle={() => { if (gsapReady()) ScrollTrigger.refresh() }}>
          <summary>Previous shows <span>{previous.length}</span></summary>
          <ul className="shows">{previous.map((concert, i) => <Show key={concert.id} concert={concert} number={i + 1} past onPreview={onPreview} />)}</ul>
        </details>
      )}
      <TicketPreview ref={ticket} concert={preview} />
    </section>
  )
}
