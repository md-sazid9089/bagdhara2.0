import type { Metadata } from 'next'

import { Checkout } from '@/components/checkout/Checkout'
import { SimplePage } from '@/components/layout/SimplePage'

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } }

export default function CheckoutPage() {
  return <SimplePage><h1>Checkout</h1><Checkout /></SimplePage>
}
