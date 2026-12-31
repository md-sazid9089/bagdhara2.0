'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

import { track } from '@/lib/client/track'

export function PageViews() {
  const path = usePathname()
  useEffect(() => {
    // Order pages carry a private token in their address, so they are not counted.
    if (!path.startsWith('/order/')) track('page_view')
  }, [path])
  return null
}
