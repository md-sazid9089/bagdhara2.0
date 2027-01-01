'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { Heading } from '@/components/shared/Heading'
import type { ModalHandle } from '@/components/shared/Modal'
import { gsap } from '@/lib/client/gsap'
import { canAnimate } from '@/lib/client/motion'
import { track } from '@/lib/client/track'
import { taka } from '@/lib/rules'
import type { Bilingual, Product } from '@/types/content'

import { useBag } from './BagProvider'
import { ProductArt } from './ProductArt'
import { QuickView } from './QuickView'

const noSubscription = () => () => {}

/** The product flies into the bag in the navigation. */
function flyToBag(card: HTMLElement) {
  const bag = document.querySelector<HTMLElement>('.nav .bag')
  const view = card.querySelector<HTMLElement>('.pd-view')
  const art = card.querySelector<HTMLElement>('.pd-art')
  if (!canAnimate() || !bag || !view || !art) return
  const bump = () => gsap.fromTo(['.bag', '.pd-bag b'], { scale: 1.18 }, { scale: 1, duration: 0.55, ease: 'elastic.out(1,.4)', clearProps: 'scale' })
  const from = view.getBoundingClientRect()
  if (from.bottom < 0 || from.top > innerHeight) return void bump()
  const to = bag.getBoundingClientRect()
  const flying = document.createElement('div')
  flying.setAttribute('aria-hidden', 'true')
  flying.append(art.cloneNode(true))
  Object.assign(flying.style, { position: 'fixed', left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, zIndex: '62', pointerEvents: 'none' })
  document.body.append(flying)
  gsap.to(flying, {
    x: to.left + to.width / 2 - from.left - from.width / 2, y: to.top + to.height / 2 - from.top - from.height / 2, scale: 0.09, duration: 0.7, ease: 'power3.in',
    onComplete() { flying.remove(); bump() },
  })
}

function Card({ product, number, onView }: { product: Product; number: number; onView: (card: HTMLElement) => void }) {
  const { add, shop } = useBag()
  const card = useRef<HTMLLIElement>(null)
  const [added, setAdded] = useState(false)
  const timer = useRef(0)
  const single = product.variants.length === 1 && !product.variants[0]!.label
  const inStock = product.variants.some((variant) => variant.available > 0)

  useEffect(() => {
    // Without a mouse, the product moves when it reaches the middle of the screen.
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) return
    const node = card.current!
    const observer = new IntersectionObserver(([entry]) => node.classList.toggle('peek', Boolean(entry?.isIntersecting)), { root: document, rootMargin: '-30% 0px -30% 0px', threshold: 0.3 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])

  const addNow = () => {
    if (!add(product, product.variants[0]!)) return
    flyToBag(card.current!)
    setAdded(true)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setAdded(false), 1500)
  }

  return (
    <li className="pd" ref={card}>
      <button type="button" className={`pd-view pd-${product.artwork}`} aria-label={`Quick view: ${product.name}`} aria-haspopup="dialog" onClick={() => onView(card.current!)}>
        <span className="pd-no" aria-hidden="true">BD-{String(number).padStart(2, '0')}</span>
        <span className="pd-art"><ProductArt product={product} /></span>
        <span className="pd-zoom" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 19 19 5M8 5h11v11" /></svg></span>
      </button>
      <p className="pd-meta"><span>{product.category.en}</span><span lang="bn">{product.category.bn}</span></p>
      <h3>{product.name}</h3>
      <p className="pd-text">{product.text}</p>
      <div className="pd-buy">
        <p className="pd-price"><b>{taka(product.price)}</b>{product.isSample && <span>{shop.priceNote || 'Sample product'}</span>}</p>
        {!inStock ? (
          <button type="button" className="pd-add" disabled>Sold out</button>
        ) : single ? (
          <button type="button" className={`pd-add${added ? ' done' : ''}`} onClick={addNow}>{added ? 'Added' : 'Add to bag'}<span className="sr">: {product.name}</span></button>
        ) : (
          <button type="button" className="pd-add" aria-haspopup="dialog" onClick={() => onView(card.current!)}>Choose size<span className="sr">: {product.name}</span></button>
        )}
      </div>
    </li>
  )
}

export function Merch({ products, heading }: { products: Product[]; heading: Bilingual }) {
  const { count: inBag, openBag } = useBag()
  // This section starts after the page head, when the saved bag is already known. The server page always shows an empty bag.
  const count = useSyncExternalStore(noSubscription, () => inBag, () => 0)
  const quickView = useRef<ModalHandle>(null)
  const [viewed, setViewed] = useState<{ product: Product; card: HTMLElement; key: number } | null>(null)
  const view = (product: Product, card: HTMLElement) => {
    setViewed((before) => ({ product, card, key: (before?.key ?? 0) + 1 }))
    quickView.current?.show()
    track('product_view', product.name)
  }
  return (
    <section className="merch" id="merch">
      <div className="pd-head">
        <Heading {...heading} />
        <button type="button" className="pd-bag" onClick={openBag} aria-label={`Open bag, ${count} item${count === 1 ? '' : 's'}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16l1 14H3L4 7Z" /><path d="M8 10V6a4 4 0 0 1 8 0v4" /></svg><span>Bag</span><b>{count}</b>
        </button>
      </div>
      <div className="pd-rule" aria-hidden="true" />
      {products.length ? (
        <ul className="pd-list">{products.map((product, i) => <Card key={product.id} product={product} number={i + 1} onView={(card) => view(product, card)} />)}</ul>
      ) : <p className="none">New merch is on the way.</p>}
      <QuickView ref={quickView} product={viewed?.product ?? null} viewKey={viewed?.key ?? 0} onAdded={() => viewed && setTimeout(() => flyToBag(viewed.card), !canAnimate() ? 0 : 280)} />
    </section>
  )
}
