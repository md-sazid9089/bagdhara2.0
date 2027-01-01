import path from 'node:path'

import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { Role } from '@/access'
import { contentVersion } from '@/hooks/revalidate'
import { OrderProblem, placeOrder } from '@/services/orders'
import { withinLimit } from '@/services/rate-limit'
import type { OrderInput } from '@/services/schemas'
import type { ProductVariant, User } from '@/types/payload'

let payload: Payload
const users = {} as Record<Role, User & { collection: 'users' }>
let variant: ProductVariant
let productId: number

beforeAll(async () => {
  payload = await getPayload({ config })
  for (const role of ['OWNER', 'MANAGER', 'CONTENT_EDITOR', 'SHOP_MANAGER'] as const) {
    const user = await payload.create({ collection: 'users', data: { name: role, email: `${role.toLowerCase()}@example.test`, password: 'integration-pass', role } })
    users[role] = { ...user, collection: 'users' }
  }
  await payload.updateGlobal({ slug: 'shop-settings', data: { checkoutOpen: true, deliveryInside: 60, deliveryOutside: 120 } })
  productId = (await payload.create({ collection: 'products', data: { name: 'Test shirt', price: 500, category: 'Test', text: 'x', artwork: 'tee', isSample: false, _status: 'published' } })).id
  variant = await payload.create({ collection: 'product-variants', data: { product: productId, sku: 'T-1', label: 'M', stock: 5 } })
})
afterAll(() => payload?.destroy())

const stock = async () => (await payload.findByID({ collection: 'product-variants', id: variant.id })).stock
const order = (quantity: number, change: Partial<OrderInput> = {}): OrderInput => ({
  submissionKey: crypto.randomUUID(), paymentMethod: 'COD', items: [{ variantId: variant.id, quantity }], expectedTotal: 500 * quantity + 60,
  customer: { name: 'Fan', phone: '01712345678', address: 'Road 1', city: 'Chattogram', zone: 'inside' }, ...change,
})

describe('orders', () => {
  it('stops when the customer saw another price', async () => {
    await expect(placeOrder(payload, order(1, { expectedTotal: 1 }))).rejects.toThrow('price changed')
    expect(await stock()).toBe(5)
  })
  it('saves the price, reserves stock and records the movement and the payment', async () => {
    const { order: saved } = await placeOrder(payload, order(1))
    expect(saved).toMatchObject({ subtotal: 500, deliveryCharge: 60, total: 560, status: 'PENDING', paymentStatus: 'UNPAID' })
    expect(await stock()).toBe(4)
    const movements = await payload.find({ collection: 'inventory-movements', where: { order: { equals: saved.id } } })
    expect(movements.docs[0]).toMatchObject({ change: -1, stockAfter: 4 })
    expect((await payload.count({ collection: 'payments', where: { order: { equals: saved.id } } })).totalDocs).toBe(1)

    await payload.update({ collection: 'products', id: productId, data: { price: 900 } })
    expect((await payload.findByID({ collection: 'orders', id: saved.id })).items[0]!.unitPrice).toBe(500)
    await payload.update({ collection: 'products', id: productId, data: { price: 500 } })
  })
  it('returns the first order when the same submission arrives several times at once', async () => {
    const input = order(1)
    const results = await Promise.all([placeOrder(payload, input), placeOrder(payload, input), placeOrder(payload, input)])
    expect(new Set(results.map((result) => result.order.id)).size).toBe(1)
    expect(await stock()).toBe(3)
  })
  it('never sells more than there is', async () => {
    const results = await Promise.allSettled([1, 2, 3, 4, 5].map(() => placeOrder(payload, order(1))))
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(3)
    expect(results.filter((result) => result.status === 'rejected').every((result) => result.reason instanceof OrderProblem)).toBe(true)
    expect(await stock()).toBe(0)
  })
  it('leaves nothing behind when the last one is gone', async () => {
    const before = (await payload.count({ collection: 'orders' })).totalDocs
    await expect(placeOrder(payload, order(1))).rejects.toThrow('only 0 left')
    expect((await payload.count({ collection: 'orders' })).totalDocs).toBe(before)
  })
  it('gives stock back once when an order is cancelled, and refuses to reopen it', async () => {
    const { docs } = await payload.find({ collection: 'orders', limit: 1 })
    const id = docs[0]!.id
    const cancel = () => payload.update({ collection: 'orders', id, data: { status: 'CANCELLED' }, user: users.SHOP_MANAGER, overrideAccess: false })
    await cancel()
    await cancel()
    expect(await stock()).toBe(1)
    await expect(payload.update({ collection: 'orders', id, data: { status: 'PENDING' } })).rejects.toThrow('cannot go from')
  })
  it('refuses sample products outside development, and stock below zero', async () => {
    await payload.update({ collection: 'products', id: productId, data: { isSample: true } })
    await expect(placeOrder(payload, order(1))).rejects.toThrow('no longer available')
    await payload.update({ collection: 'products', id: productId, data: { isSample: false } })
    await expect(payload.create({ collection: 'inventory-movements', data: { variant: variant.id, change: -50, reason: 'CORRECTION' } })).rejects.toThrow('not enough stock')
  })
  it('deletes an unsold product with its stock records, but keeps a sold one', async () => {
    const product = await payload.create({ collection: 'products', data: { name: 'Mistake', price: 1, category: 'Test', text: 'x', artwork: 'tee' } })
    const unsold = await payload.create({ collection: 'product-variants', data: { product: product.id, sku: 'T-2', stock: 3 } })
    await payload.delete({ collection: 'products', id: product.id })
    expect((await payload.count({ collection: 'product-variants', where: { id: { equals: unsold.id } } })).totalDocs).toBe(0)
    await expect(payload.delete({ collection: 'products', id: productId })).rejects.toThrow('part of an order')
    await expect(payload.delete({ collection: 'product-variants', id: variant.id })).rejects.toThrow('part of an order')
  })
  it('takes delivery charges in whole taka only', async () =>
    await expect(payload.updateGlobal({ slug: 'shop-settings', data: { deliveryInside: 60.5 } })).rejects.toThrow())
  it('refuses online payment while it is not configured', async () =>
    await expect(placeOrder(payload, order(1, { paymentMethod: 'SSLCOMMERZ' }))).rejects.toThrow('not available'))
})

describe('permissions', () => {
  const read = (collection: 'orders' | 'booking-requests' | 'tracks' | 'users' | 'products', role?: Role) =>
    payload.find({ collection, overrideAccess: false, ...(role && { user: users[role] }) })
  it('keeps private records private', async () => {
    for (const collection of ['orders', 'booking-requests', 'users'] as const) await expect(read(collection)).rejects.toThrow()
    await expect(read('orders', 'CONTENT_EDITOR')).rejects.toThrow()
    await expect(read('booking-requests', 'SHOP_MANAGER')).rejects.toThrow()
    await expect(read('orders', 'SHOP_MANAGER')).resolves.toBeTruthy()
    expect((await read('users', 'MANAGER')).docs.map((user) => (user as User).role)).toEqual(['MANAGER'])
  })
  it('lets nobody raise their own role', async () => {
    const id = users.CONTENT_EDITOR.id
    await payload.update({ collection: 'users', id, data: { role: 'OWNER', name: 'New name' }, user: users.CONTENT_EDITOR, overrideAccess: false })
    expect(await payload.findByID({ collection: 'users', id })).toMatchObject({ role: 'CONTENT_EDITOR', name: 'New name' })
  })
  it('keeps the last owner', async () =>
    await expect(payload.delete({ collection: 'users', id: users.OWNER.id })).rejects.toThrow('last owner'))
  it('blocks editors from commerce and shop staff from content', async () => {
    await expect(payload.update({ collection: 'products', id: productId, data: { price: 1 }, user: users.CONTENT_EDITOR, overrideAccess: false })).rejects.toThrow()
    await expect(payload.updateGlobal({ slug: 'site-settings', data: { title: 'x' }, user: users.SHOP_MANAGER, overrideAccess: false })).rejects.toThrow()
  })
  it('shows published records only', async () => {
    const media = await payload.create({ collection: 'media', data: { alt: 'x' }, filePath: path.resolve('public/assets/brand/wordmark.webp') })
    const album = await payload.create({ collection: 'albums', data: { title: 'Draft album', cover: media.id, _status: 'draft' } })
    const albums = () => payload.find({ collection: 'albums', overrideAccess: false })
    expect((await albums()).totalDocs).toBe(0)
    await payload.update({ collection: 'albums', id: album.id, data: { _status: 'published' } })
    expect((await albums()).totalDocs).toBe(1)
    // An unpublished edit of a published record stays out of sight too.
    await payload.update({ collection: 'albums', id: album.id, data: { title: 'Secret title' }, draft: true })
    expect((await albums()).docs[0]!.title).toBe('Draft album')
    await expect(payload.delete({ collection: 'media', id: media.id })).rejects.toThrow('still used by album "Secret title"')
    const track = await payload.create({ collection: 'tracks', data: { title: 'Song', album: album.id, _status: 'draft' }, draft: true })
    await expect(payload.delete({ collection: 'albums', id: album.id })).rejects.toThrow('still used by song "Song"')
    await payload.delete({ collection: 'tracks', id: track.id })
    await payload.delete({ collection: 'albums', id: album.id })
    await payload.delete({ collection: 'media', id: media.id })
  })
  it('refuses short passwords and keeps shop staff away from band files', async () => {
    await expect(payload.create({ collection: 'users', data: { name: 'x', email: 'weak@example.test', password: 'short', role: 'MANAGER' } })).rejects.toThrow('at least 12')
    await expect(payload.update({ collection: 'users', id: users.MANAGER.id, data: { password: 'short' } })).rejects.toThrow('at least 12')
    await expect(payload.update({ collection: 'media', id: 1, data: { alt: 'x' }, user: users.SHOP_MANAGER, overrideAccess: false })).rejects.toThrow()
  })
})

describe('bookings', () => {
  const convert = async (id: number, role: Role) => {
    const { createLocalReq } = await import('payload')
    const { convertBooking } = await import('@/services/convert-booking')
    const req = await createLocalReq({ user: users[role] }, payload)
    req.routeParams = { id: String(id) }
    return convertBooking(req)
  }
  it('becomes one private concert, and only once it is confirmed', async () => {
    const booking = await payload.create({ collection: 'booking-requests', data: { fullName: 'Organizer', phone: '01700000000', city: 'Sylhet', proposedDate: '2027-05-01', status: 'NEW' } })
    expect((await convert(booking.id, 'CONTENT_EDITOR')).status).toBe(403)
    expect((await convert(booking.id, 'MANAGER')).status).toBe(409)
    await payload.update({ collection: 'booking-requests', id: booking.id, data: { status: 'CONFIRMED' } })
    const answers = await Promise.all([convert(booking.id, 'MANAGER'), convert(booking.id, 'MANAGER')])
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409])

    const publicConcerts = () => payload.find({ collection: 'concerts', overrideAccess: false })
    expect((await publicConcerts()).totalDocs).toBe(0)
    const { docs } = await payload.find({ collection: 'concerts', draft: true })
    await payload.update({ collection: 'concerts', id: docs[0]!.id, data: { _status: 'published' } })
    expect((await publicConcerts()).totalDocs).toBe(0)
    // The venue came from the organizer, so it is a draft too. Approving the concert must say so instead of hiding it.
    const approve = () => payload.update({ collection: 'concerts', id: docs[0]!.id, data: { isPublic: true } })
    await expect(approve()).rejects.toThrow('still a draft')
    const venue = (await payload.find({ collection: 'venues', draft: true })).docs[0]!
    await payload.update({ collection: 'venues', id: venue.id, data: { _status: 'published' } })
    await approve()
    await expect(payload.update({ collection: 'venues', id: venue.id, data: { _status: 'draft' } })).rejects.toThrow('Unpublish the concert first')
    await expect(payload.delete({ collection: 'venues', id: venue.id })).rejects.toThrow('still used by')
    const shown = await publicConcerts()
    expect(shown.totalDocs).toBe(1)
    expect(JSON.stringify(shown.docs)).not.toMatch(/Organizer|01700000000|booking/)
  })
})

it('counts attempts across requests', async () => {
  const headers = new Headers()
  const results = []
  for (let i = 0; i < 4; i++) results.push(await withinLimit(payload, headers, 'test', 3, 3600))
  expect(results).toEqual([true, true, true, false])
})

it('moves the public content on when a scheduled record is published', async () => {
  const product = await payload.create({ collection: 'products', data: { name: 'Later', price: 100, category: 'Test', text: 'x', artwork: 'tee', _status: 'draft' } })
  await payload.jobs.queue({ task: 'schedulePublish', input: { type: 'publish', doc: { relationTo: 'products', value: product.id } } })
  const before = await contentVersion(payload)
  await payload.jobs.run()
  expect((await payload.findByID({ collection: 'products', id: product.id }))._status).toBe('published')
  expect(await contentVersion(payload)).not.toBe(before)
})
