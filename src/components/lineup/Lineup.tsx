'use client'

import { memo, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from 'react'
import { flushSync } from 'react-dom'

import { useAfterLoad } from '@/lib/client/after-load'
import type { Bilingual, Member } from '@/types/content'

import { Character } from './Character'
import { CHARACTERS } from './characters'
import { MemberProfile, type ProfileHandle } from './MemberProfile'
import { mountJourney, type Journey } from './journey'

type OpenProfile = (index: number, event: React.MouseEvent<HTMLButtonElement>) => void

/** The cast never renders again while the page scrolls. Only its styles change. */
const Cast = memo(function Cast({ members, onOpen }: { members: Member[]; onOpen: React.RefObject<OpenProfile> }) {
  return (
    <div id="lu-stage">
      {members.map((person, i) => (
        <button key={person.id} type="button" className="lu-actor" aria-haspopup="dialog" aria-label={`Open profile: ${person.name}`} onClick={(event) => onOpen.current(i, event)}>
          <Character character={person.character} id={`lu-cut${i}`} hit style={{ animationDelay: `${-i * 0.83}s` }} />
        </button>
      ))}
    </div>
  )
})

/** Name and instrument of the member in the middle. */
function Caption({ members, ref }: { members: Member[]; ref: Ref<(index: number) => void> }) {
  const [active, setActive] = useState(0)
  // In step with the frame that is being drawn, so the name never belongs to somebody else.
  useImperativeHandle(ref, () => (index) => flushSync(() => setActive(index)), [])
  const member = members[active] ?? members[0]!
  const end = active === members.length - 1
  return (
    <div className="lu-foot" data-first={active === 0 || undefined} style={{ '--accent': CHARACTERS[member.character].color } as CSSProperties}>
      <div id="lu-caption" aria-live="polite">
        <div id="lu-role">{member.role.en}</div>
        <h3 id="lu-who" className={member.name.length > 22 ? 'lu-long' : undefined}>{member.name}</h3>
      </div>
      <i className="lu-room" aria-hidden="true" />
      <div className="lu-side"><div id="lu-hint">
        <span id="lu-prompt">{end ? 'Scroll up' : 'Scroll down'}</span><span id="lu-dir">{end ? '↑' : '↓'}</span>
      </div></div>
    </div>
  )
}

type Props = { members: Member[]; heading: Bilingual; team: { name: string; text: string }[] }

export function Lineup({ members, heading, team }: Props) {
  const section = useRef<HTMLElement>(null)
  const show = useRef<(index: number) => void>(null)
  const profile = useRef<ProfileHandle>(null)
  const journey = useRef<Journey | null>(null)
  const press = useRef({ x: 0, y: 0, scroll: 0, moving: false })
  const loaded = useAfterLoad()

  useEffect(() => {
    const root = section.current!
    journey.current = mountJourney(root, members.length, (index) => show.current?.(index))
    let scrolledAt = -1e9
    const onScroll = () => { scrolledAt = performance.now() }
    const onDown = (event: PointerEvent) => {
      press.current = { x: event.clientX, y: event.clientY, scroll: scrollY, moving: performance.now() - scrolledAt < 120 }
    }
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('pointerdown', onDown, true)
    return () => {
      journey.current?.destroy()
      removeEventListener('scroll', onScroll)
      removeEventListener('pointerdown', onDown, true)
    }
  }, [members.length])

  // A tap that stops a scroll is not a request to open a profile.
  const wasScrolling = (event: React.MouseEvent) =>
    event.detail > 0 && (press.current.moving || Math.abs(scrollY - press.current.scroll) > 4 || Math.hypot(event.clientX - press.current.x, event.clientY - press.current.y) > 10)

  const onOpen = useRef<OpenProfile>(() => {})
  useEffect(() => { onOpen.current = (index, event) => { if (!wasScrolling(event)) profile.current?.open(index, event.currentTarget) } })

  return (
    <section
      ref={section} className="lineup" id="lineup" aria-label="Band lineup"
      style={{ '--stops': members.length - 1 } as CSSProperties}
    >
      <svg width="0" height="0" className="lu-defs" aria-hidden="true"><defs><image id="lu-art" href={loaded ? '/assets/illustrations/lineup-characters.webp' : undefined} width="1092" height="557" /></defs></svg>
      <div id="lu-journey">
        <div id="lu-view">
          <div className="lu-scene">
            <h2 className="lu-title" lang="bn">{heading.bn}<small lang="en">{heading.en}</small></h2>
            <Cast members={members} onOpen={onOpen} />
            <div id="lu-coach" />
          </div>
          <Caption ref={show} members={members} />
        </div>
      </div>
      <p className="team">
        {team.map((person, i) => <span key={person.name}>{i > 0 && ' '}<b>{person.name}</b> {person.text}</span>)}
      </p>
      <MemberProfile ref={profile} members={members} onClosed={() => journey.current?.refresh()} />
    </section>
  )
}
