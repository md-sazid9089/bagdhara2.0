'use client'

import { useRef, useState, type FormEvent, type Ref } from 'react'

import { CloseButton, Modal, type ModalHandle } from '@/components/shared/Modal'
import { taka } from '@/lib/rules'
import type { Product } from '@/types/content'

import { useBag } from './BagProvider'
import { ProductArt } from './ProductArt'

function Choice({ product, onAdded }: { product: Product; onAdded: () => void }) {
  const { add } = useBag()
  const sized = product.variants.some((variant) => variant.label)
  const [variantId, setVariantId] = useState(sized ? null : (product.variants[0]?.id ?? null))
  const [wanted, setWanted] = useState(1)
  const [error, setError] = useState('')
  const form = useRef<HTMLFormElement>(null)
  const variant = product.variants.find((item) => item.id === variantId)
  const inStock = product.variants.some((item) => item.available > 0)
  const max = variant?.available ?? 10
  const quantity = Math.min(wanted, Math.max(1, max))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!variant) {
      setError('Choose a size first.')
      form.current!.querySelector('input')?.focus()
      return
    }
    const added = add(product, variant, quantity)
    if (!added) return setError('You already have all of these in your bag.')
    onAdded()
  }
  return (
    <form noValidate ref={form} onSubmit={submit}>
      <fieldset hidden={!sized}>
        <legend>Size</legend>
        <div className="opts">
          {product.variants.map((item) => (
            <label key={item.id} className={item.available ? undefined : 'gone'}>
              <input type="radio" name="size" value={item.id} checked={variantId === item.id} disabled={!item.available} onChange={() => { setVariantId(item.id); setError('') }} />
              {item.label}{!item.available && <span className="sr"> (sold out)</span>}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="err" id="qv-err" role="alert">{error}</p>
      <div className="qv-row">
        <div className="qty" role="group" aria-label="Quantity">
          <button type="button" aria-label="One fewer" disabled={quantity < 2} onClick={() => setWanted(quantity - 1)}>−</button>
          <output aria-live="polite">{quantity}</output>
          <button type="button" aria-label="One more" disabled={quantity >= max} onClick={() => setWanted(quantity + 1)}>+</button>
        </div>
        <button className="pd-add solid" disabled={!inStock}>{inStock ? 'Add to bag' : 'Sold out'}</button>
      </div>
    </form>
  )
}

export function QuickView({ ref, product, viewKey, onAdded }: { ref: React.RefObject<ModalHandle | null>; product: Product | null; viewKey: number; onAdded: () => void }) {
  const { shop } = useBag()
  return (
    <Modal ref={ref as Ref<ModalHandle>} kind="zoom" className="qv" aria-labelledby="qv-name">
      <div className={`qv-pic pd-${product?.artwork}`}>{product && <span className="pd-art"><ProductArt product={product} /></span>}</div>
      <div className="qv-info">
        <p className="pd-meta"><span>{product?.category.en}</span><span lang="bn">{product?.category.bn}</span></p>
        <h2 id="qv-name">{product?.name}</h2>
        <p id="qv-text">{product?.text}</p>
        {product?.details && <p className="qv-details">{product.details}</p>}
        <p className="pd-price"><b id="qv-price">{product && taka(product.price)}</b>{product?.isSample && <span>{shop.priceNote || 'Sample product'}</span>}</p>
        {product && <Choice key={viewKey} product={product} onAdded={() => { ref.current?.hide(); onAdded() }} />}
      </div>
      <CloseButton />
    </Modal>
  )
}
