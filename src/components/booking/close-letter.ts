import { gsap } from '@/lib/client/gsap'

/**
 * Folds the letter twice, slides it into the envelope, closes the flap and presses the postmark. About two seconds.
 * The layout stays as it is until the end: only transforms move.
 */
export function closeLetter(post: HTMLElement): Promise<void> {
  const part = (name: string) => post.querySelector<HTMLElement>(name)!
  const slot = part('.slot'), letter = part('.letter'), folds = part('.folds'), top = part('.fold-1'), middle = part('.fold-2'), last = part('.fold-3'), pocket = part('.pocket'), flap = part('.flap')
  const pocketBox = pocket.getBoundingClientRect()
  const inside = pocketBox.top - last.getBoundingClientRect().top + Math.max(0, top.offsetHeight - middle.offsetHeight) + 14
  // What is longer than the envelope disappears in it instead of coming out below or beside it.
  const box = slot.getBoundingClientRect()
  const [mouth, floor] = [pocketBox.top - box.top, pocketBox.bottom - box.top - 3]
  slot.style.clipPath = `polygon(-100vw -100vh, 200vw -100vh, 200vw ${mouth}px, 100% ${mouth}px, 100% ${floor}px, 0 ${floor}px, 0 ${mouth}px, -100vw ${mouth}px)`
  // A form sent with the Enter key can be far above the envelope.
  const away = pocketBox.bottom > innerHeight + 8 || pocketBox.top < 60
  if (away) pocket.scrollIntoView({ block: pocketBox.height > innerHeight - 90 ? 'start' : 'end', behavior: 'smooth' })

  return new Promise((resolve) => {
    gsap.set(flap, { transformPerspective: 1800, rotationX: 180, transformOrigin: '50% 0%' })
    gsap.timeline({ delay: away ? 0.55 : 0, onComplete: resolve })
      .to('.post-actions', { opacity: 0, duration: 0.2 }, 0)
      .to(top, { rotationX: -179, transformOrigin: '50% 100%', duration: 0.5, ease: 'power2.inOut' }, 0)
      .to(folds, { rotationX: -179.5, transformOrigin: '50% 100%', duration: 0.55, ease: 'power2.inOut' }, 0.3)
      // The top part is longer than the one under it. Its edge shows as plain paper.
      .set(top.children, { opacity: 0 }, 0.4)
      .to(letter, { y: inside, duration: 0.5, ease: 'power2.inOut' }, 0.82)
      .to(flap, { rotationX: 90, duration: 0.2, ease: 'power1.in' }, 1.22)
      .set(flap, { zIndex: 4, '--flap': 'var(--env-flap)' })
      .to(flap, { rotationX: 0, duration: 0.26, ease: 'power2.out' })
      .fromTo('.arrival', { autoAlpha: 0, scale: 1.45 }, { autoAlpha: 0.92, scale: 1, duration: 0.2, ease: 'power3.in' }, 1.72)
  })
}

/** Back to the open envelope, for the next letter. */
export function openLetter(post: HTMLElement) {
  post.querySelector<HTMLElement>('.slot')!.style.clipPath = ''
  for (const child of post.querySelectorAll<HTMLElement>('.fold-1 > *')) child.style.opacity = ''
  for (const name of ['.letter', '.folds', '.fold-1', '.flap', '.arrival', '.post-actions']) post.querySelector<HTMLElement>(name)?.removeAttribute('style')
}
