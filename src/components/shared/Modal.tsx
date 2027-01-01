'use client'

import { useCallback, useEffect, useImperativeHandle, useRef, type DialogHTMLAttributes, type ReactNode, type Ref } from 'react'

import { gsap, gsapReady } from '@/lib/client/gsap'
import { canAnimate } from '@/lib/client/motion'

export type ModalHandle = { show: () => void; hide: () => void; element: HTMLDialogElement | null }

const MOTION = {
  sheet: { from: { y: 70, opacity: 0 }, to: { y: 40, opacity: 0 } },
  lightbox: { from: { y: 0, opacity: 0 }, to: { y: 40, opacity: 0 } },
  drawer: { from: { xPercent: 100 }, to: { xPercent: 100 } },
  zoom: { from: { scale: 0.94, opacity: 0 }, to: { scale: 0.95, opacity: 0 } },
  menu: { from: { y: -24, opacity: 0 }, to: { y: -20, opacity: 0 } },
}

type Props = Omit<DialogHTMLAttributes<HTMLDialogElement>, 'ref' | 'open'> & {
  ref?: Ref<ModalHandle>
  kind: keyof typeof MOTION
  children: ReactNode
  onOpened?: (dialog: HTMLDialogElement) => void
  onClosed?: () => void
}

/**
 * A native dialog with the site's entrance and exit. Clicking the backdrop, Escape or any
 * element with `data-close` closes it, and focus returns to where it was.
 */
export function Modal({ ref, kind, children, onOpened, onClosed, ...props }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)

  const show = useCallback(() => {
    const node = dialog.current
    if (!node || node.open) return
    opener.current = document.activeElement as HTMLElement | null
    node.showModal()
    if (canAnimate()) {
      gsap.fromTo(node, MOTION[kind].from, { x: 0, y: 0, xPercent: 0, scale: 1, opacity: 1, duration: 0.46, ease: 'power3.out', clearProps: 'all', overwrite: true })
    }
    onOpened?.(node)
  }, [kind, onOpened])

  const hide = useCallback(() => {
    const node = dialog.current
    if (!node?.open) return
    if (!canAnimate()) return node.close()
    node.classList.add('out')
    gsap.to(node, {
      ...MOTION[kind].to, duration: 0.26, ease: 'power2.in', overwrite: true,
      onComplete() {
        node.close()
        node.classList.remove('out')
        gsap.set(node, { clearProps: 'all' })
      },
    })
  }, [kind])

  useImperativeHandle(ref, () => ({ show, hide, get element() { return dialog.current } }), [show, hide])

  useEffect(() => {
    const node = dialog.current!
    // Dragging outside a scrolling part must not move the page behind the dialog.
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length > 1) return
      for (let item = event.target as Element | null; item && item !== node.parentElement; item = item.parentElement) {
        if (item.scrollHeight > item.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(item).overflowY)) return
      }
      event.preventDefault()
    }
    node.addEventListener('touchmove', onTouchMove, { passive: false })
    return () => {
      node.removeEventListener('touchmove', onTouchMove)
      if (gsapReady()) gsap.killTweensOf(node)
      if (node.open) node.close()
    }
  }, [])

  return (
    <dialog
      {...props}
      ref={dialog}
      onClick={(event) => {
        props.onClick?.(event)
        // next/link prevents the default action, so only a click on the backdrop looks at that.
        if ((event.target as Element).closest('[data-close]') || (event.target === event.currentTarget && !event.defaultPrevented)) hide()
      }}
      onCancel={(event) => {
        event.preventDefault()
        hide()
      }}
      onClose={() => {
        if (opener.current?.isConnected) opener.current.focus({ preventScroll: true })
        onClosed?.()
      }}
    >
      {children}
    </dialog>
  )
}

export const CloseButton = ({ label = 'Close', className = 'x' }: { label?: string; className?: string }) => (
  <button type="button" className={className} data-close aria-label={label}>×</button>
)
