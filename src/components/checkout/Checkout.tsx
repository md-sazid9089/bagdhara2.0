'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, type FormEvent } from 'react'

import { useBag } from '@/components/merch/BagProvider'
import { Field } from '@/components/shared/Field'
import { useJsonForm } from '@/lib/client/form'
import { taka } from '@/lib/rules'

export function Checkout() {
  const { lines, subtotal, shop, clear } = useBag()
  const router = useRouter()
  const { errors, message, sending, send, clearError } = useJsonForm<{ url: string }>('/api/site/orders')
  const [zone, setZone] = useState<'inside' | 'outside' | ''>('')
  const [leaving, setLeaving] = useState(false)
  const attempt = useRef({ key: '', body: '' })
  const delivery = zone ? shop.delivery[zone] : null

  if (leaving) return <p className="lede tw:!mt-8" role="status">Opening your order.</p>
  if (!lines.length) {
    return <div className="none"><p>Your bag is empty.</p><Link className="btn" href="/#merch">See the merch</Link></div>
  }
  if (!shop.open) {
    return <div className="none"><p>{shop.bagNote || 'The shop is not taking orders yet.'}</p><Link className="btn" href="/#merch">Back to the merch</Link></div>
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    const customer = Object.fromEntries(Object.entries(fields).filter(([name]) => name.startsWith('customer.')).map(([name, value]) => [name.slice(9), value]))
    const body = {
      paymentMethod: fields.paymentMethod ?? 'COD', customer,
      items: lines.map((line) => ({ variantId: line.variant.id, quantity: line.quantity })),
      expectedTotal: subtotal + (delivery ?? 0),
    }
    // A retry of the same order keeps its key, so it cannot be placed twice. A changed order gets a new one.
    const text = JSON.stringify(body)
    if (text !== attempt.current.body) attempt.current = { key: crypto.randomUUID(), body: text }
    const answer = await send({ ...body, submissionKey: attempt.current.key }, event.currentTarget)
    if (!answer.ok) return
    setLeaving(true)
    clear()
    if (answer.data.url.startsWith('/')) {
      router.push(answer.data.url)
      router.refresh() // the shared layout still holds the stock from before this order
    }
    else location.assign(answer.data.url)
  }

  return (
    <form noValidate onSubmit={submit} onInput={(event) => clearError((event.target as HTMLInputElement).name)} className="tw:!mt-8 tw:grid tw:items-start tw:gap-8 tw:lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="slip tw:grid tw:gap-6">
        <h2>Delivery</h2>
        <div className="two">
          <Field name="customer.name" label="Your name" error={errors['customer.name']} required>{(field) => <input {...field} autoComplete="name" maxLength={120} />}</Field>
          <Field name="customer.phone" label="Mobile number" error={errors['customer.phone']} required>{(field) => <input {...field} type="tel" autoComplete="tel" maxLength={40} />}</Field>
        </div>
        <Field name="customer.email" label="Email" hint="(optional)" error={errors['customer.email']}>{(field) => <input {...field} type="email" autoComplete="email" maxLength={200} />}</Field>
        <Field name="customer.address" label="Address" error={errors['customer.address']} required>{(field) => <textarea {...field} rows={2} autoComplete="street-address" maxLength={500} />}</Field>
        <div className="two">
          <Field name="customer.city" label="City or district" error={errors['customer.city']} required>{(field) => <input {...field} autoComplete="address-level2" maxLength={120} />}</Field>
          <Field name="customer.zone" label="Delivery area" error={errors['customer.zone']} required>
            {(field) => (
              <select {...field} value={zone} onChange={(event) => setZone(event.target.value as typeof zone)}>
                <option value="" disabled>Choose</option>
                <option value="inside" disabled={shop.delivery.inside === null}>Inside {shop.homeCity}</option>
                <option value="outside" disabled={shop.delivery.outside === null}>Rest of Bangladesh</option>
              </select>
            )}
          </Field>
        </div>
        <Field name="customer.note" label="Note for the delivery" hint="(optional)" error={errors['customer.note']}>{(field) => <input {...field} maxLength={500} />}</Field>
        <fieldset>
          <legend>Payment</legend>
          <div className="opts">
            <label><input type="radio" name="paymentMethod" value="COD" defaultChecked />Cash on delivery</label>
            {shop.onlinePayments && <label><input type="radio" name="paymentMethod" value="SSLCOMMERZ" />Pay online</label>}
          </div>
        </fieldset>
      </div>
      <aside aria-label="Your order">
        <h2>Your order</h2>
        <ul className="goods">
          {lines.map(({ product, variant, quantity }) => (
            <li key={variant.id}>
              <span>{quantity} × {product.name}{variant.label && `, ${variant.label}`}{product.isSample && <small>Sample product</small>}</span>
              <b>{taka(product.price * quantity)}</b>
            </li>
          ))}
        </ul>
        <dl className="totals">
          <dt>Subtotal</dt><dd>{taka(subtotal)}</dd>
          <dt>Delivery</dt><dd>{delivery === null ? 'Choose an area' : taka(delivery)}</dd>
          <dt className="sum">Total</dt><dd className="sum">{taka(subtotal + (delivery ?? 0))}</dd>
        </dl>
        <button className="btn big-cta tw:!mt-6 tw:w-full" disabled={sending}>{sending ? 'Placing your order' : 'Place order'}</button>
        <p className="err tw:!mt-3" role="alert">{message}</p>
      </aside>
    </form>
  )
}
