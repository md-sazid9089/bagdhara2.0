'use client'

import { createContext, useCallback, useContext, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'

import type { ModalHandle } from '@/components/shared/Modal'
import { track } from '@/lib/client/track'
import { MAX_PER_LINE } from '@/lib/constants'
import type { Product, Shop, Variant } from '@/types/content'

import { BagDrawer } from './BagDrawer'

const STORE = 'bagdhara.bag.v2'
type Saved = { v: number; n: number }
export type BagLine = { product: Product; variant: Variant; quantity: number }

/** The bag lives in localStorage, so it survives visits and stays equal across tabs. */
const store = {
  raw: null as string | null,
  value: [] as Saved[],
  listeners: new Set<() => void>(),
  read(): Saved[] {
    let raw: string | null = null
    try { raw = localStorage.getItem(STORE) } catch { return store.value }
    if (raw === store.raw) return store.value
    store.raw = raw
    try {
      const parsed: unknown = JSON.parse(raw ?? '[]')
      store.value = Array.isArray(parsed) ? parsed.filter((item): item is Saved => Number.isInteger(item?.v) && Number.isInteger(item?.n) && item.n > 0 && item.n <= MAX_PER_LINE) : []
    } catch { store.value = [] }
    return store.value
  },
  write(value: Saved[]) {
    try { localStorage.setItem(STORE, JSON.stringify(value)) } catch { store.value = value }
    store.listeners.forEach((listener) => listener())
  },
  subscribe(listener: () => void) {
    store.listeners.add(listener)
    addEventListener('storage', listener)
    return () => { store.listeners.delete(listener); removeEventListener('storage', listener) }
  },
}
const EMPTY: Saved[] = []

type Bag = {
  lines: BagLine[]
  count: number
  subtotal: number
  shop: Shop
  products: Product[]
  /** Returns how many were really added, limited by stock. */
  add: (product: Product, variant: Variant, quantity?: number) => number
  setQuantity: (variantId: number, quantity: number) => void
  clear: () => void
  openBag: () => void
}
const Context = createContext<Bag>(null!)
export const useBag = () => useContext(Context)

export function BagProvider({ products, shop, children }: { products: Product[]; shop: Shop; children: ReactNode }) {
  const saved = useSyncExternalStore(store.subscribe, store.read, () => EMPTY)
  const drawer = useRef<ModalHandle>(null)
  const [announcement, setAnnouncement] = useState('')

  const lines = useMemo(() => saved.flatMap(({ v, n }): BagLine[] => {
    for (const product of products) {
      const variant = product.variants.find((item) => item.id === v)
      if (variant) return variant.available ? [{ product, variant, quantity: Math.min(n, variant.available) }] : []
    }
    return []
  }), [saved, products])

  const setQuantity = useCallback((variantId: number, quantity: number) => {
    store.write(store.read().flatMap((item) => (item.v !== variantId ? [item] : quantity > 0 ? [{ v: variantId, n: Math.min(MAX_PER_LINE, quantity) }] : [])))
  }, [])
  const add = useCallback((product: Product, variant: Variant, quantity = 1) => {
    const current = store.read()
    const before = current.find((item) => item.v === variant.id)?.n ?? 0
    const after = Math.min(variant.available, before + quantity)
    if (after <= before) {
      setAnnouncement(`No more of ${product.name} available`)
      return 0
    }
    store.write(before ? current.map((item) => (item.v === variant.id ? { v: item.v, n: after } : item)) : [...current, { v: variant.id, n: after }])
    setAnnouncement(`${product.name}${variant.label ? `, size ${variant.label},` : ''} added to bag`)
    track('add_to_bag', product.name)
    return after - before
  }, [])

  const bag = useMemo<Bag>(() => ({
    lines, products, shop, add, setQuantity,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotal: lines.reduce((sum, line) => sum + line.quantity * line.product.price, 0),
    clear: () => store.write([]),
    openBag: () => drawer.current?.show(),
  }), [lines, products, shop, add, setQuantity])

  return (
    <Context.Provider value={bag}>
      {children}
      <BagDrawer ref={drawer} />
      <p className="sr" role="status">{announcement}</p>
    </Context.Provider>
  )
}
