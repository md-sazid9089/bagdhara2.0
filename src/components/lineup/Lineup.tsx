'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { flushSync } from 'react-dom'

import { useAfterLoad } from '@/lib/client/after-load'
import { motion } from '@/lib/client/motion'
import type { Bilingual, Member } from '@/types/content'

import { Character } from './Character'
import { CHARACTERS } from './characters'
import { MemberProfile, type ProfileHandle } from './MemberProfile'
import { mountJourney, type Journey } from './journey'

type Props = { members: Member[]; heading: Bilingual; team: { name: string; text: string }[] }

export function Lineup({ members, heading, team }: Props) {
  const section = useRef<HTMLElement>(null)
  const name = useRef<HTMLHeadingElement>(null)
  const profile = useRef<ProfileHandle>(null)
  const journey = useRef<Journey | null>(null)
  const press = useRef({ x: 0, y: 0, scroll: 0, moving: false })
  const [active, setActive] = useState(0)
  const loaded = useAfterLoad()
  const member = members[active]!
  const last = members.length - 1

  useEffect(() => {
    const root = section.current!
    journey.current = mountJourney(root, members.length, (index) => {
      flushSync(() => setActive(index))
      if (!motion.reduced) {
        name.current?.animate([{ opacity: 0.4, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 230 })
      }
    })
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

  return (
    <section
      ref={section} className="lineup" id="lineup" aria-label="Band lineup"
      style={{ '--accent': CHARACTERS[member.character].color, '--stops': last } as CSSProperties}
      data-first={active === 0 || undefined}
    >
      <svg width="0" height="0" className="lu-defs" aria-hidden="true"><defs><image id="lu-art" href={loaded ? '/assets/illustrations/lineup-characters.webp' : undefined} width="1092" height="557" /></defs></svg>
      <div id="lu-journey">
        <div id="lu-view">
          <div className="lu-scene">
            <h2 className="lu-title" lang="bn">{heading.bn}<small lang="en">{heading.en}</small></h2>
            <div id="lu-stage">
              {members.map((person, i) => (
                <button key={person.id} type="button" className="lu-actor" aria-haspopup="dialog" aria-label={`Open profile: ${person.name}`}
                  onClick={(event) => { if (!wasScrolling(event)) profile.current?.open(i, event.currentTarget) }}>
                  <Character character={person.character} id={`lu-cut${i}`} hit style={{ animationDelay: `${-i * 0.83}s` }} />
                </button>
              ))}
            </div>
            <div id="lu-coach" />
          </div>
          <div className="lu-foot">
            <div aria-live="polite">
              <div id="lu-role">{member.role.en}</div>
              <h3 id="lu-who" ref={name} className={member.name.length > 22 ? 'lu-long' : undefined}>{member.name}</h3>
            </div>
            <i className="lu-room" aria-hidden="true" />
            <div className="lu-side"><div id="lu-hint">
              <span id="lu-prompt">{active === last ? 'Scroll up' : 'Scroll down'}</span><span id="lu-dir">{active === last ? '↑' : '↓'}</span>
            </div></div>
          </div>
        </div>
      </div>
      <p className="team">
        {team.map((person, i) => <span key={person.name}>{i > 0 && ' '}<b>{person.name}</b> {person.text}</span>)}
      </p>
      <MemberProfile ref={profile} members={members} onClosed={() => journey.current?.refresh()} />
    </section>
  )
}
