'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { useBag } from '@/components/merch/BagProvider'
import { Modal, type ModalHandle } from '@/components/shared/Modal'
import { gsap, withGsap } from '@/lib/client/gsap'
import { canAnimate, motion } from '@/lib/client/motion'
import { colourNavigation, watchSections } from '@/lib/client/surroundings'
import type { NavItem } from '@/types/content'

import { MusicPlayer } from './MusicPlayer'

export function Nav({ items }: { items: NavItem[] }) {
  const path = usePathname()
  const home = path === '/'
  const [section, setSection] = useState('')
  const [hovered, setHovered] = useState<string | null>(null)
  const links = useRef<HTMLElement>(null)
  const bar = useRef<HTMLElement>(null)
  const barShown = useRef(false)
  const menu = useRef<ModalHandle>(null)
  const { count, openBag } = useBag()
  const current = home ? section : ''

  useEffect(() => {
    if (!home) return
    const sections = [...document.querySelectorAll('main > section[id]')]
    const colours = colourNavigation()
    const stop = watchSections(sections, [{ from: 42, to: 50, onChange: setSection }, { from: 9, to: 17, onChange: colours.change }])
    return () => { stop(); colours.stop() }
  }, [home])

  // The double line under the active link slides from one link to the next.
  useEffect(() => withGsap(() => {
    const place = () => {
      const target = links.current?.querySelector<HTMLElement>(`[data-section="${hovered ?? current}"]`)
      const duration = motion.reduced ? 0 : 0.45
      if (!target?.offsetWidth) {
        barShown.current = false
        return void gsap.to(bar.current, { opacity: 0, duration: motion.reduced ? 0 : 0.25, overwrite: 'auto' })
      }
      const position = { x: target.offsetLeft + 14, scaleX: target.offsetWidth - 28 }
      if (!barShown.current) gsap.set(bar.current, position)
      barShown.current = true
      gsap.to(bar.current, { ...position, opacity: 1, duration, ease: 'power3.out', overwrite: 'auto' })
    }
    place()
    void document.fonts.ready.then(place)
    addEventListener('resize', place)
    return () => removeEventListener('resize', place)
  }), [current, hovered])

  const href = (item: NavItem) => (home ? `#${item.section}` : `/#${item.section}`)
  const openMenu = () => {
    menu.current?.show()
    if (canAnimate() && menu.current?.element) {
      gsap.from(menu.current.element.querySelectorAll('a'), { x: -22, opacity: 0, duration: 0.42, stagger: 0.035, delay: 0.06, ease: 'power3.out', clearProps: 'all' })
    }
  }

  return (
    <>
      <header className="nav">
        {home ? (
          <a className="logo" href="#top" aria-label="Bagdhara, top of page"><span className="art wm" aria-hidden="true" /></a>
        ) : (
          <Link className="logo" href="/" aria-label="Bagdhara, home page"><span className="art wm" aria-hidden="true" /></Link>
        )}
        <nav className="links" aria-label="Main" ref={links} onPointerLeave={() => setHovered(null)}>
          <i aria-hidden="true" ref={bar} />
          {items.map((item) => (
            <a key={item.section} href={href(item)} data-section={item.section} aria-current={item.section === current || undefined} onPointerEnter={(event) => event.pointerType === 'mouse' && setHovered(item.section)}>
              {item.label}
            </a>
          ))}
        </nav>
        <MusicPlayer />
        <button type="button" className="bag" onClick={openBag} aria-label={`Bag, ${count} item${count === 1 ? '' : 's'}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4zM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8" /></svg>
          <span>Bag </span><b id="bag-n">{count}</b>
        </button>
        <button type="button" className="menu" aria-haspopup="dialog" onClick={openMenu}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5h18M3 12h18M3 17.5h18" /></svg><span>Menu</span>
        </button>
      </header>
      <Modal ref={menu} kind="menu" className="mdlg" aria-label="Menu">
        <div className="hd">
          <span className="art wm" aria-hidden="true" />
          <button type="button" className="x" data-close aria-label="Close menu">×</button>
        </div>
        {items.map((item) => (
          <a key={item.section} href={href(item)} data-close aria-current={item.section === current || undefined}>
            <span className="d">{item.label}</span><span lang="bn">{item.labelBn}</span>
          </a>
        ))}
      </Modal>
    </>
  )
}
