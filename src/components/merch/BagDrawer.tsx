'use client'

import Link from 'next/link'
import { useCallback, useRef, type Ref } from 'react'

import { Modal, type ModalHandle } from '@/components/shared/Modal'
import { gsap } from '@/lib/client/gsap'
import { canAnimate } from '@/lib/client/motion'
import { MAX_PER_LINE } from '@/lib/constants'
import { taka } from '@/lib/rules'

import { useBag, type BagLine } from './BagProvider'
import { ProductArt } from './ProductArt'

function Line({ line, onRemoved }: { line: BagLine; onRemoved: () => void }) {
  const { setQuantity } = useBag()
  const { product, variant, quantity } = line
  const name = `${product.name}${variant.label ? `, size ${variant.label}` : ''}`
  const change = (next: number) => { setQuantity(variant.id, next); if (next < 1) onRemoved() }
  return (
    <li>
      <div className={`bg-pic pd-${product.artwork}`} aria-hidden="true"><span className="pd-art"><ProductArt product={product} /></span></div>
      <div className="bg-top"><h3>{product.name}{variant.label && <span>Size {variant.label}</span>}</h3><b>{taka(product.price * quantity)}</b></div>
      <div className="bg-ctl">
        <span className="qty">
          <button type="button" aria-label={`One fewer ${name}`} onClick={() => change(quantity - 1)}>−</button>
          <output>{quantity}</output>
          <button type="button" aria-label={`One more ${name}`} disabled={quantity >= Math.min(variant.available, MAX_PER_LINE)} onClick={() => change(quantity + 1)}>+</button>
        </span>
        <button type="button" className="bg-del" aria-label={`Remove ${name}`} onClick={() => change(0)}>Remove</button>
      </div>
    </li>
  )
}

export function BagDrawer({ ref }: { ref: Ref<ModalHandle> }) {
  const { lines, subtotal, shop } = useBag()
  const root = useRef<HTMLHeadingElement>(null)
  const onOpened = useCallback((dialog: HTMLElement) => {
    const items = dialog.querySelectorAll('li')
    if (canAnimate() && items.length) gsap.from(items, { x: 40, opacity: 0, duration: 0.45, stagger: 0.06, delay: 0.12, ease: 'power3.out', clearProps: 'all' })
  }, [])

  return (
    <Modal ref={ref} kind="drawer" className={`drawer${lines.length ? '' : ' empty'}`} aria-labelledby="b-h" onOpened={onOpened}>
      <div className="hd"><h2 id="b-h" tabIndex={-1} ref={root}>Your bag</h2><button type="button" className="x" data-close aria-label="Close bag">×</button></div>
      <ul>{lines.map((line) => <Line key={line.variant.id} line={line} onRemoved={() => root.current?.focus()} />)}</ul>
      <div className="bg-empty"><p>Your bag is empty.</p><Link className="pd-add" href="/#merch" data-close>See the merch</Link></div>
      <div className="bg-foot">
        <p className="bg-sum"><span>Subtotal</span><b aria-live="polite">{taka(subtotal)}</b></p>
        <p className="bg-note">{shop.open ? 'Delivery is added at checkout.' : shop.bagNote}</p>
        {shop.open && <Link className="pd-add solid" href="/checkout" data-close>Check out</Link>}
        <button type="button" className={`pd-add${shop.open ? '' : ' solid'}`} data-close>Continue shopping</button>
      </div>
    </Modal>
  )
}
