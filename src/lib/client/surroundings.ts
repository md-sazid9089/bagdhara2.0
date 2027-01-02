/** How long the navigation takes to change colour. The same time is in refinements.css. */
const CHANGE = 500
/** Sections in which the navigation is light with dark letters. */
const LIGHT = new Set(['story'])

type Watch = { from: number; to: number; onChange: (id: string) => void }

/**
 * Reports the section that crosses a band of the screen, given in percent from the top. The current section
 * stays until it has left the band completely, so small movements at a border never switch back and forth.
 * Positions are read once and again when the page changes height. A scroll only compares numbers.
 * The sections are looked up each time, because some of them join the page after this has started.
 */
export function watchSections(main: Element, watches: Watch[]) {
  const abort = new AbortController()
  const on = { signal: abort.signal, passive: true }
  const current = watches.map(() => '')
  let places: { id: string; top: number; bottom: number }[] = []
  let frame = 0
  const compare = () => {
    frame = 0
    watches.forEach(({ from, to, onChange }, w) => {
      const low = scrollY + (innerHeight * from) / 100
      const high = scrollY + (innerHeight * to) / 100
      const inBand = places.filter((place) => place.top < high && place.bottom > low)
      const next = inBand[0]?.id
      if (!next || inBand.some((place) => place.id === current[w])) return
      current[w] = next
      onChange(next)
    })
  }
  const queue = () => { frame ||= requestAnimationFrame(compare) }
  const measure = () => {
    places = [...main.querySelectorAll(':scope > section[id]')].map((section) => {
      const { top, bottom } = section.getBoundingClientRect()
      return { id: section.id, top: top + scrollY, bottom: bottom + scrollY }
    })
    queue()
  }
  const sizes = new ResizeObserver(measure)
  sizes.observe(main)
  addEventListener('scroll', queue, on)
  addEventListener('resize', measure, on)
  return () => {
    abort.abort()
    sizes.disconnect()
    cancelAnimationFrame(frame)
  }
}

/**
 * Gives the navigation the colours of the section behind it. Only two attributes on the page change, without
 * React; the colours and their transition are in refinements.css.
 */
export function colourNavigation() {
  const { dataset } = document.documentElement
  let timer = 0
  const change = (id: string) => {
    const before = dataset.around
    clearTimeout(timer)
    // Letters that go from light to dark change at the moment when both are equally readable.
    dataset.aroundMove = before === undefined ? 'now' : LIGHT.has(before) === LIGHT.has(id) ? 'fade' : 'flip'
    dataset.around = id
    timer = window.setTimeout(() => { delete dataset.aroundMove }, CHANGE + 40)
  }
  const stop = () => {
    clearTimeout(timer)
    delete dataset.around
    delete dataset.aroundMove
  }
  return { change, stop }
}
