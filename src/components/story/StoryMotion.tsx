'use client'

import { useEffect, useRef } from 'react'

import { mountStory } from './drive'

/** Starts the drive on the story section around it. The section itself is rendered on the server. */
export function StoryMotion() {
  const marker = useRef<HTMLSpanElement>(null)
  useEffect(() => mountStory(marker.current!.closest<HTMLElement>('.story')!), [])
  return <span ref={marker} hidden />
}
