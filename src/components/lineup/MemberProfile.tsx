'use client'

import { useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from 'react'
import { flushSync } from 'react-dom'

import { ArrowIcon } from '@/components/shared/Icons'
import { motion } from '@/lib/client/motion'
import type { Member } from '@/types/content'

import { Character } from './Character'
import { CHARACTERS } from './characters'

export type ProfileHandle = { open: (index: number, from: HTMLElement) => void }
const EASE = 'cubic-bezier(.2,.85,.25,1)'

export function MemberProfile({ ref, members, onClosed }: { ref: Ref<ProfileHandle>; members: Member[]; onClosed: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const shade = useRef<HTMLDivElement>(null)
  const from = useRef<HTMLElement | null>(null)
  const closing = useRef(false)
  const top = useRef(0)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [index, setIndex] = useState(0)
  const member = members[index]!
  const wrap = (value: number) => (value + members.length) % members.length

  const animate = (node: Element | null | undefined, frames: Keyframe[], duration: number, delay = 0, easing = EASE) =>
    motion.reduced || !node ? null : node.animate(frames, { duration, delay, easing, fill: 'both' })
  const parts = () => [...card.current!.querySelectorAll('.lu-r')]

  /** Where the tapped character stands, so the card can grow out of it and shrink back into it. */
  const atCharacter = () => {
    const actors = from.current!.parentElement!.children
    const actor = (actors[index] as HTMLElement).style.visibility === 'hidden' ? from.current! : actors[index]!
    const a = actor.getBoundingClientRect()
    const c = card.current!.getBoundingClientRect()
    return `translate(${a.left + a.width / 2 - c.left - c.width / 2}px,${a.top + a.height * 0.4 - c.top - c.height / 2}px) scale(.24)`
  }

  useImperativeHandle(ref, () => ({
    open(next, element) {
      if (dialog.current!.open || closing.current) return
      top.current = scrollY
      from.current = element
      flushSync(() => setIndex(next))
      document.documentElement.classList.add('lu-locked')
      dialog.current!.showModal()
      sheet.current!.scrollTop = 0
      card.current!.querySelector<HTMLElement>('#lu-close')!.focus({ preventScroll: true })
      const actor = element.getBoundingClientRect()
      const box = card.current!.getBoundingClientRect()
      const start = `translate(${actor.left + actor.width / 2 - box.left - box.width / 2}px,${actor.top + actor.height * 0.4 - box.top - box.height / 2}px) scale(.24)`
      animate(shade.current, [{ opacity: 0 }, { opacity: 1 }], 420)
      animate(element.firstElementChild, [{ scale: 1 }, { scale: 1.1 }], 420)
      animate(card.current, [{ transform: start, opacity: 0 }, { opacity: 1, offset: 0.45 }, { transform: 'none', opacity: 1 }], 540)
      parts().forEach((part, i) =>
        animate(part, part.id === 'lu-portrait' ? [{ opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1 }] : [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], 270, 150 + i * 36),
      )
    },
  }))

  const close = async () => {
    if (!dialog.current?.open || closing.current) return
    closing.current = true
    const actor = from.current!.firstElementChild
    const running = [
      animate(card.current, [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.5 }, { transform: atCharacter(), opacity: 0 }], 340, 0, 'cubic-bezier(.5,0,.6,1)'),
      animate(shade.current, [{ opacity: 1 }, { opacity: 0 }], 340),
      animate(actor, [{ scale: 1.1 }, { scale: 1 }], 340),
    ]
    await Promise.all(running.map((item) => item?.finished.catch(() => {})))
    if (!dialog.current) return
    dialog.current.close()
    for (const node of [card.current, shade.current, actor, ...parts()]) {
      node?.getAnimations().forEach((item) => { if (!(item instanceof CSSAnimation) && !(item instanceof CSSTransition)) item.cancel() })
    }
    from.current!.focus({ preventScroll: true })
    requestAnimationFrame(() => {
      document.documentElement.classList.remove('lu-locked')
      if (Math.abs(scrollY - top.current) > 0.5) scrollTo({ top: top.current, behavior: 'instant' })
      closing.current = false
      onClosed()
    })
  }

  const step = (direction: number) => {
    if (closing.current) return
    flushSync(() => setIndex(wrap(index + direction)))
    sheet.current!.scrollTop = 0
    parts().forEach((part, i) =>
      animate(part, [{ opacity: 0, transform: `translateX(${direction * (part.id === 'lu-portrait' ? 0 : 22)}px)` }, { opacity: 1, transform: 'none' }], 280, i * 24),
    )
  }

  return (
    <dialog
      ref={dialog} id="lu-modal" aria-labelledby="lu-credit" aria-describedby="lu-bio" style={{ '--accent': CHARACTERS[member.character].color } as CSSProperties}
      onCancel={(event) => { event.preventDefault(); void close() }}
      onClick={(event) => { if (event.target === dialog.current || event.target === shade.current) void close() }}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        step(event.key === 'ArrowLeft' ? -1 : 1)
      }}
      onTouchStart={(event) => { const point = event.touches[0]; touch.current = event.touches.length === 1 && point ? { x: point.clientX, y: point.clientY } : null }}
      onTouchEnd={(event) => {
        const start = touch.current
        const point = event.changedTouches[0]
        touch.current = null
        if (!start || !point) return
        const x = point.clientX - start.x
        if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(point.clientY - start.y) * 1.4) step(x < 0 ? 1 : -1)
      }}
    >
      <div id="lu-shade" ref={shade} />
      <div id="lu-card" ref={card}>
        <div id="lu-sheet" ref={sheet}>
          <div className="lu-frame"><img id="lu-portrait" className="lu-r" src={member.photo} alt={`${member.name} performing`} style={{ objectPosition: member.focus }} loading="lazy" /></div>
          <div className="lu-info">
            <p id="lu-detail" className="lu-r"><span lang="bn">{member.role.bn}</span><span>{member.role.en}</span></p>
            <h3 id="lu-credit" className="lu-r" aria-live="polite">{member.name}</h3>
            <p id="lu-bio" className="lu-r">{member.bio}</p>
            <div className="lu-base lu-r">
              <button type="button" aria-label={`Previous member: ${members[wrap(index - 1)]!.name}`} onClick={() => step(-1)}><ArrowIcon back /></button>
              <button type="button" aria-label={`Next member: ${members[wrap(index + 1)]!.name}`} onClick={() => step(1)}><ArrowIcon /></button>
              <Character character={member.character} id="lu-cutp" halo htmlId="lu-mini" />
            </div>
          </div>
        </div>
        <button type="button" id="lu-close" aria-label="Close profile" onClick={() => void close()}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
    </dialog>
  )
}
