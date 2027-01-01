import { gsap, gsapReady, ScrollTrigger, withGsap } from '@/lib/client/gsap'
import { motion, motionScope } from '@/lib/client/motion'

/**
 * Drives the truck past one roadside sign per chapter while the page scrolls.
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
  const layers = all<SVGSVGElement>('.st-lay')
  const chapters = all('.st-ch')
  const faces = all('.st-num')
  const language = one<HTMLButtonElement>('.st-lang')
  const last = chapters.length - 1
  const place = { at: -1 }
  const bounce = { y: 0, tilt: 0 }
  let stops = chapters.map(() => 0)
  let offstage = 0
  let scale = 1
  let previousX: number | null = null
  let push = 0
  let calmDown = 0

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

  const setBody = () => body.setAttribute('transform', `translate(0 ${bounce.y.toFixed(2)}) rotate(${bounce.tilt.toFixed(3)} 500 480)`)
  const drive = () => {
    const { at } = place
    const from = Math.floor(at)
    const x = at < 0 ? stops[0]! + (offstage - stops[0]!) * -at : from >= last ? stops[last]! : stops[from]! + (stops[from + 1]! - stops[from]!) * (at - from)
    truck.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`
    const turn = (x / (96 * scale)) * 57.2958
    wheels.forEach((wheel) => wheel.setAttribute('transform', `rotate(${turn.toFixed(1)} ${wheel.dataset.x} 480)`))
    if (previousX !== null && Math.abs(x - previousX) > 0.05) {
      const moved = x - previousX
      const jolt = Math.max(-1, Math.min(1, (moved - push) / (24 * scale)))
      push += (moved - push) * 0.35
      gsap.killTweensOf(bounce)
      bounce.tilt += (-jolt * 1.5 - bounce.tilt) * 0.22
      bounce.y = Math.sin(x / (46 * scale)) * 2.6 * Math.min(1, Math.abs(moved) / 2)
      setBody()
      clearTimeout(calmDown)
      calmDown = window.setTimeout(() => {
        push = 0
        gsap.to(bounce, { y: 0, tilt: 0, duration: 0.9, ease: 'elastic.out(1,.45)', onUpdate: setBody })
      }, 70)
    }
    previousX = x
  }
  const measure = () => {
    const width = truck.clientWidth || truck.getBoundingClientRect().width
    const road = section.clientWidth
    scale = width / 968
    const start = Math.max(8, road * 0.05)
    const end = sign.getBoundingClientRect().left - section.getBoundingClientRect().left - width - Math.max(10, road * 0.02)
    stops = chapters.map((_, i) => start + ((end - start) * i) / Math.max(1, last))
    offstage = -width * 1.05
    drive()
  }
  const fits = () => {
    const before = section.className
    section.classList.add('run')
    const room = getComputedStyle(chapters[0]!).display === 'flex' ? -84 : truck.getBoundingClientRect().top - one('.st-main').getBoundingClientRect().bottom - 4
    const result = [false, true].every((english) => {
      section.classList.toggle('en', english)
      return chapters.every((chapter) => chapter.querySelector<HTMLElement>('.st-txt')!.offsetHeight <= chapter.clientHeight + room)
    })
    section.className = before
    return result
  }
  const setMode = () => {
    const runs = !motion.reduced && last > 0 && fits()
    section.classList.toggle('run', runs)
    place.at = runs ? -1 : last
    previousX = null
    measure()
    return runs
  }

  const buildTimeline = () => {
    if (!section.classList.contains('run')) return
    // Written for four chapters over 100 units. Other counts keep the same pace per chapter.
    const span = 100 / chapters.length
    const pace = span / 25
    const holds = chapters.map((_, i) => (i === 0 ? 12 * pace : i === last ? 100 - 13 * pace : (i + 0.5) * span))
    const line = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.7, invalidateOnRefresh: true } })
    line.set({}, {}, 100)
    line.fromTo(place, { at: -1 }, { at: 0, duration: 9 * pace, ease: 'power2.out', onUpdate: drive }, 0)
    for (let i = 1; i <= last; i++) {
      const at = i * span
      const old = chapters[i - 1]!
      const next = chapters[i]!
      const t = (value: number) => value * pace
      const within = (chapter: Element, selector: string) => chapter.querySelector(selector)
      line
        .to(place, { at: i, duration: holds[i]! - holds[i - 1]! - t(9), ease: 'power2.inOut', onUpdate: drive }, holds[i - 1]! + t(5))
        .to(within(old, '.st-txt'), { opacity: 0, y: -18, duration: t(3.6), ease: 'power1.in' }, at - t(4))
        .set(next, { opacity: 1 }, at - t(3))
        .fromTo(within(next, '.st-txt'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: t(4.6), ease: 'power2.out', immediateRender: false }, at + t(0.2))
        .fromTo(within(next, '.st-big'), { opacity: 0, rotation: 1 }, { opacity: 1, rotation: -2.6, duration: t(6), ease: 'power1.inOut' }, at - t(3))
        .fromTo(within(next, '.st-small'), { opacity: 0, y: 16, rotation: 11 }, { opacity: 1, y: 0, rotation: 6, duration: t(5), ease: 'power1.out' }, at - t(0.5))
        .to(within(old, '.st-small'), { opacity: 0, duration: t(2.5) }, at - t(3))
        .set(old, { opacity: 0 }, at + t(3.2))
        .to(one('.st-face'), { scaleX: 0, duration: t(1.4), ease: 'power1.in' }, at - t(1.4))
        .set(faces[i - 1]!, { opacity: 0 }, at)
        .set(faces[i]!, { opacity: 1 }, at)
        .to(one('.st-face'), { scaleX: 1, duration: t(1.6), ease: 'power1.out' }, at)
    }
    layers.forEach((layer, i) => line.to(layer, { x: -[24, 64, 130][i]!, duration: 100 }, 0))
  }

  let stop = () => {}
  const start = () => {
    stop()
    // Runs before the scroll animations are built, and again whenever motion is switched.
    const stopMode = motion.subscribe(setMode)
    setMode()
    const stopScope = motionScope(buildTimeline)
    stop = () => { stopMode(); stopScope() }
  }
  // Without the animation library, the chapters stay a normal page that can be read from top to bottom.
  const cancelStart = withGsap(start)
  const recheck = () => {
    if (!gsapReady()) return
    if (!motion.reduced && fits() !== section.classList.contains('run')) start()
    else measure()
    ScrollTrigger.refresh()
  }
  void document.fonts.ready.then(() => { if (!signal.aborted) recheck() })
  let size = `${innerWidth}`
  let timer = 0
  addEventListener('resize', () => {
    // Phone toolbars change only the height. Rebuilding then would make the page jump.
    if (size === `${innerWidth}`) return
    size = `${innerWidth}`
    clearTimeout(timer)
    timer = window.setTimeout(recheck, 150)
  }, { signal })

  return () => {
    abort.abort()
    clearTimeout(timer)
    clearTimeout(calmDown)
    loader.disconnect()
    cancelStart()
    stop()
    if (gsapReady()) gsap.killTweensOf(bounce)
  }
}
