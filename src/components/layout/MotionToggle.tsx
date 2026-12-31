'use client'

import { useRef } from 'react'

import { motion, useReducedMotion } from '@/lib/client/motion'

export function MotionToggle() {
  const reduced = useReducedMotion()
  const button = useRef<HTMLButtonElement>(null)
  const toggle = () => {
    // Sections change height with motion off. Keep the button under the pointer.
    const before = button.current!.getBoundingClientRect().top
    motion.set(!reduced)
    scrollBy({ top: button.current!.getBoundingClientRect().top - before, behavior: 'instant' })
  }
  return <button ref={button} type="button" id="calm" onClick={toggle}>{reduced ? 'Turn motion on' : 'Turn motion off'}</button>
}
