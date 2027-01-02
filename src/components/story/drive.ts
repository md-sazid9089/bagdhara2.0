import { gsapReady, ScrollTrigger, withGsap } from '@/lib/client/gsap'
import { motion } from '@/lib/client/motion'
import { mountStops, type Frame } from '@/lib/client/stops'

/** How far the hills, the village and the roadside grass move over the whole journey, in pixels. */
const PARALLAX = [22, 66, 140]
const clamp = (value: number) => Math.min(1, Math.max(0, value))
const between = (value: number, from: number, to: number) => clamp((value - from) / (to - from))

/**
 * Drives the truck past one roadside sign per chapter while the page scrolls. Truck, sign, text and photos
 * all follow the same position, so they always reach a chapter together.
 * When a chapter's text does not fit on the screen, the section stays a normal, readable page.
 */
export function mountStory(section: HTMLElement) {
  const abort = new AbortController()
  const { signal } = abort
  const one = <T extends Element = HTMLElement>(selector: string) => section.querySelector<T>(selector)!
  const all = <T extends Element = HTMLElement>(selector: string) => [...section.querySelectorAll<T>(selector)]
  const truck = one<SVGSVGElement>('.st-truck')
  const body = one<SVGGElement>('.st-body')
  const wheels = all<SVGGElement>('.st-hub')
  const sign = one<SVGSVGElement>('.st-sign')
  const face = one<SVGGElement>('.st-face')
  const layers = all<SVGSVGElement>('.st-lay')
  const chapters = all('.st-ch').map((root) => ({
    root, text: root.querySelector<HTMLElement>('.st-txt')!, big: root.querySelector<HTMLElement>('.st-big')!, small: root.querySelector<HTMLElement>('.st-small')!,
  }))
  const faces = all<SVGGElement>('.st-num')
  const language = one<HTMLButtonElement>('.st-lang')
  const last = chapters.length - 1
  let first = 0
  let end = 0
  let offstage = 0
  let scale = 1

  language.addEventListener('click', () => {
    const english = section.classList.toggle('en')
    section.lang = english ? 'en' : 'bn'
    language.textContent = english ? 'বাংলা' : 'English'
    language.lang = english ? 'bn' : 'en'
  }, { signal })

  // Photos and the truck load only when the section is close.
  const loader = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return
    all('.st-ph').forEach((photo) => { if (photo.dataset.src) photo.style.backgroundImage = `url("${photo.dataset.src}")` })
    const art = one<SVGImageElement>('#st-art')
    art.setAttribute('href', art.dataset.src!)
    loader.disconnect()
  }, { root: document, rootMargin: '150% 0px' })
  loader.observe(section)

  // The truck. It comes in from the left once, then belongs to the scroll position.
  let arriving = 0
  let arrived = false
  let previousX = 0
  let speed = 0
  let tilt = 0
  const moveTruck = (x: number, delta: number) => {
    truck.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`
    const turn = ((x / (96 * scale)) * 57.2958).toFixed(1)
    wheels.forEach((wheel) => { wheel.style.transform = `rotate(${turn}deg)` })
    // The body leans back when the truck pulls away and forward when it brakes, and rocks a little on the way.
    const now = delta ? (x - previousX) / scale / delta : 0
    previousX = x
    const pull = Math.max(-1, Math.min(1, (now - speed) / 900))
    speed += (now - speed) * Math.min(1, delta * 9)
    tilt += (-pull * 1.3 - tilt) * Math.min(1, delta * 11)
    const rocking = Math.min(1, Math.abs(speed) / 260)
    const settled = Math.abs(speed) < 2 && Math.abs(tilt) < 0.01
    if (settled) { speed = 0; tilt = 0 }
    body.style.transform = `translateY(${settled ? 0 : (Math.sin(x / (46 * scale)) * 2.4 * rocking).toFixed(2)}px) rotate(${tilt.toFixed(3)}deg)`
    return !settled
  }

  let drawn: string[] = []
  /** Writes a style only when it has changed, so that resting chapters cost nothing. */
  const put = (slot: number, node: HTMLElement | SVGElement, opacity: number, transform: string) => {
    const next = `${opacity.toFixed(3)}|${transform}`
    if (drawn[slot] === next) return
    drawn[slot] = next
    node.style.opacity = opacity.toFixed(3)
    node.style.transform = transform
  }
  const draw = ({ at, drift, delta }: Frame) => {
    chapters.forEach(({ root, text, big, small }, i) => {
      const offset = at - i
      const away = Math.abs(offset)
      const side = Math.sign(offset)
      const slot = i * 4
      const near = away < 0.72
      put(slot, root, near ? 1 : 0, '')
      root.style.visibility = near ? 'visible' : 'hidden'
      if (!near) return
      // One text has gone before the next one comes. The photos overlap, so the page is never empty.
      const reading = 1 - between(away, 0.14, 0.49)
      put(slot + 1, text, reading, `translateY(${(-side * (1 - reading) * 14).toFixed(2)}px)`)
      const seen = 1 - between(away, 0.3, 0.7)
      put(slot + 2, big, seen, `translateX(${(-offset * 46).toFixed(2)}px) rotate(${(-2.6 - offset * 2).toFixed(2)}deg)`)
      put(slot + 3, small, 1 - between(away, 0.24, 0.62), `translateX(${(-offset * 84).toFixed(2)}px) rotate(${(6 - offset * 4).toFixed(2)}deg)`)
    })
    const nearest = Math.round(at)
    faces.forEach((item, i) => { const opacity = i === nearest ? '1' : '0'; if (item.style.opacity !== opacity) item.style.opacity = opacity })
    // The sign turns around its post and shows the next year at the halfway point.
    const turned = between(Math.abs(at - nearest), 0.22, 0.5)
    face.style.transform = `scaleX(${Math.cos((turned * Math.PI) / 2).toFixed(4)})`
    layers.forEach((layer, i) => { layer.style.transform = `translate3d(${((-PARALLAX[i]! * drift) / last).toFixed(2)}px,0,0)` })

    if (arrived && arriving < 1) arriving = Math.min(1, arriving + delta / 1.3)
    const coming = (1 - arriving) ** 3
    // The truck keeps creeping while a chapter rests, so that every scroll is answered.
    const x = first + ((end - first) * (at * 0.9 + drift * 0.1)) / last
    const moving = moveTruck(x + (offstage - first) * coming, delta)
    return moving || (arrived && arriving < 1)
  }
  /** The plain page: every chapter as the stylesheet has it, and the truck at the last sign. */
  const park = () => {
    drawn = []
    for (const { root, text, big, small } of chapters) for (const node of [root, text, big, small]) node.removeAttribute('style')
    for (const node of [...faces, face, ...layers]) node.removeAttribute('style')
    moveTruck(end, 0)
  }

  const measure = () => {
    const width = truck.clientWidth || truck.getBoundingClientRect().width
    const road = section.clientWidth
    scale = width / 968
    first = Math.max(8, road * 0.05)
    end = sign.getBoundingClientRect().left - section.getBoundingClientRect().left - width - Math.max(10, road * 0.02)
    offstage = -width * 1.05
  }
  const fits = () => {
    const before = section.className
    section.classList.add('run')
    const room = getComputedStyle(chapters[0]!.root).display === 'flex' ? -84 : truck.getBoundingClientRect().top - one('.st-main').getBoundingClientRect().bottom - 4
    const result = [false, true].every((english) => {
      section.classList.toggle('en', english)
      return chapters.every(({ root, text }) => text.offsetHeight <= root.clientHeight + room)
    })
    section.className = before
    return result
  }

  const stops = mountStops({ track: section, view: one('.st-view'), last, draw, measure, onNear: (near) => section.classList.toggle('st-near', near) })
  stops.enable(false)
  const setMode = () => {
    const runs = !motion.reduced && last > 0 && fits()
    section.classList.toggle('run', runs)
    stops.enable(runs)
    stops.refresh()
    if (!runs) park()
  }
  const arrival = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return
    arrived = true
    stops.refresh()
    arrival.disconnect()
  }, { root: document, threshold: 0.5 })

  let stopMode = () => {}
  const cancelStart = withGsap(() => {
    stopMode = motion.subscribe(setMode)
    setMode()
    // The road, because the truck itself still waits outside the screen.
    arrival.observe(one('.st-road'))
    ScrollTrigger.refresh()
  })
  const recheck = () => {
    if (!gsapReady()) return
    setMode()
    ScrollTrigger.refresh()
  }
  void document.fonts.ready.then(() => { if (!signal.aborted) recheck() })
  let width = innerWidth
  let timer = 0
  addEventListener('resize', () => {
    // Phone toolbars change only the height. Rebuilding then would make the page jump.
    if (width === innerWidth) return
    width = innerWidth
    clearTimeout(timer)
    timer = window.setTimeout(recheck, 150)
  }, { signal })

  return () => {
    abort.abort()
    clearTimeout(timer)
    loader.disconnect()
    arrival.disconnect()
    cancelStart()
    stopMode()
    stops.destroy()
  }
}
