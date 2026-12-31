import { Draggable, gsap } from '@/lib/client/gsap'
import { motion, motionScope } from '@/lib/client/motion'

const SPEED = 18 // pixels per second

export type Carousel = { halt: (value: boolean) => void; rest: (milliseconds: number) => void; destroy: () => void }

/** The endless row of train windows: it drifts by itself, follows a drag, and slips a little on scroll. */
export function mountCarousel(root: HTMLElement, onOpen: (index: number) => void): Carousel {
  const abort = new AbortController()
  const { signal } = abort
  const hero = root.closest<HTMLElement>('.hero')!
  const row = root.querySelector<HTMLElement>('.cars')!
  const windows = [...root.querySelectorAll<HTMLElement>('.win')]
  const offset = { x: 0, slip: 0, lead: 0 }
  let boxes: { node: HTMLElement; left: number; width: number; at: number | null }[] = []
  let total = 1
  let speed = 0
  let restUntil = 0
  let hovered = false
  let dragging = false
  let halted = false
  let visible = true
  let draggedAt = -1e9
  const now = () => performance.now()

  const rest = (milliseconds: number) => { restUntil = Math.max(restUntil, now() + milliseconds) }
  const measure = () => {
    boxes = windows.map((node) => ({ node, left: node.offsetLeft, width: node.offsetWidth, at: null }))
    total = row.offsetWidth + parseFloat(getComputedStyle(row).columnGap || '0')
  }
  const place = () => {
    const shift = offset.x + offset.slip + offset.lead
    const margin = (total - innerWidth) / 2
    for (const box of boxes) {
      const min = -margin - box.width / 2
      const x = Math.round((gsap.utils.wrap(min, min + total, box.left + shift) - box.left) * 100) / 100
      if (x !== box.at) {
        box.at = x
        box.node.style.transform = `translate3d(${x}px,0,0)`
      }
    }
  }
  const tick = (_time: number, delta: number) => {
    const moving = !motion.reduced && !halted && !hovered && !dragging && now() > restUntil && !document.hidden
    speed += ((moving ? SPEED : 0) - speed) * Math.min(1, delta / (moving ? 1400 : 260))
    if (speed < 0.05) {
      speed = 0
      if (!moving) return
    }
    offset.x -= (speed * Math.min(delta, 60)) / 1000
    place()
  }

  measure()
  place()
  gsap.ticker.add(tick)

  const proxy = document.createElement('div')
  let startedAt = 0
  let startX = 0
  const follow = function (this: Draggable) {
    if (Math.abs(this.x - startedAt) > 5) draggedAt = now()
    offset.x = startX + this.x - startedAt
    place()
  }
  const [drag] = Draggable.create(proxy, {
    type: 'x', trigger: root, inertia: !motion.reduced, minimumMovement: 6, dragClickables: true,
    cursor: 'grab', activeCursor: 'grabbing', throwResistance: 1400, maxDuration: 1.6, allowContextMenu: true,
    onPress() {
      gsap.killTweensOf(offset, 'x')
      startedAt = this.x
      startX = offset.x
      dragging = true
      speed = 0
    },
    onDrag: follow,
    onThrowUpdate: follow,
    onRelease() { if (!this.isThrowing) { dragging = false; rest(1600) } },
    onThrowComplete() { dragging = false; rest(1600) },
    onClick(event: PointerEvent) {
      const index = windows.indexOf((event.target as Element).closest?.('.win') as HTMLElement)
      if (index >= 0) onOpen(index)
    },
  })

  root.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') hovered = true }, { signal })
  root.addEventListener('pointerleave', () => { hovered = false }, { signal })
  windows.forEach((node, index) => {
    node.addEventListener('focus', () => {
      if (!node.matches(':focus-visible')) return
      root.scrollLeft = 0
      hovered = true
      const box = boxes[index]!
      gsap.to(offset, { x: offset.x + innerWidth / 2 - (box.left + (box.at ?? 0) + box.width / 2), duration: motion.reduced ? 0 : 0.6, ease: 'power3.out', overwrite: true, onUpdate: place })
    }, { signal })
    node.addEventListener('blur', () => { hovered = false; rest(1200) }, { signal })
    // Keyboard activation arrives here; pointer clicks also pass through Draggable above.
    node.addEventListener('click', () => { if (now() - draggedAt > 250) onOpen(index) }, { signal })
  })

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry || entry.isIntersecting === visible) return
    visible = entry.isIntersecting
    hero.classList.toggle('away', !visible)
    gsap.ticker[visible ? 'add' : 'remove'](tick)
  }, { root: document })
  observer.observe(hero)
  const resizer = new ResizeObserver(() => { measure(); place() })
  resizer.observe(row)
  addEventListener('resize', () => { measure(); place() }, { signal })

  const arriving = document.documentElement.classList.contains('arrive') && scrollY < 40
  if (!arriving) document.documentElement.classList.remove('arrive')
  const stopScope = motionScope(({ phone, first }) => {
    if (first && arriving) {
      rest(6000)
      if (!phone) {
        document.documentElement.classList.remove('arrive')
        gsap.timeline()
          .from('.nav', { opacity: 0, duration: 0.3, clearProps: 'opacity' }, 0)
          .fromTo('.coach', { xPercent: 100 }, { xPercent: 0, duration: 1.6, ease: 'power4.out', clearProps: 'transform' }, 0.2)
          .fromTo(offset, { lead: () => Math.min(innerWidth * 0.1, 150) }, { lead: 0, duration: 1.7, ease: 'power3.out', onUpdate: place }, 0.3)
          .from('.signs p', { x: 46, duration: 1.1, ease: 'power3.out', stagger: 0.05, clearProps: 'transform' }, 0.95)
          .from('.unit', { x: 34, duration: 1, ease: 'power3.out', clearProps: 'transform' }, 1.05)
      }
    }
    gsap.to(offset, { slip: () => -Math.min(innerWidth * 0.18, 240), ease: 'none', onUpdate: place, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.5, invalidateOnRefresh: true } })
  })
  const stopMotion = motion.subscribe((reduced) => {
    if (drag) drag.vars.inertia = !reduced
    if (reduced) offset.lead = offset.slip = 0
    place()
  })

  return {
    halt: (value) => { halted = value },
    rest: (milliseconds) => { hovered = false; rest(milliseconds) },
    destroy() {
      abort.abort()
      observer.disconnect()
      resizer.disconnect()
      gsap.ticker.remove(tick)
      stopScope()
      stopMotion()
      drag?.kill()
      gsap.killTweensOf(offset)
    },
  }
}
