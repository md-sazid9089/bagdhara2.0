import type { CollectionConfig } from 'payload'

import { allow, allowField, hasArea, hiddenUnless, nobody } from '@/access'
import { ORDER_EMAILS, ORDER_STATUSES, PAYMENT_STATUSES, RECONCILIATION_STATUSES, RESERVATION_STATUSES } from '@/lib/constants'
import { applyMovement, deleteUnsoldVariant, deleteUnsoldVariants, enforceOrderRules, queueOrderEmails, recordInitialStock, syncPayments } from '@/hooks/commerce'

import { revalidateAfterChange, revalidateAfterDelete } from '@/hooks/revalidate'

import { contentCollection, orderField, slugField } from './shared'

const labels = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value.replaceAll('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase()) }))
const locked = { access: { update: () => false }, admin: { readOnly: true } }

export const Products = contentCollection({
  slug: 'products',
  beforeDelete: [deleteUnsoldVariants],
  area: 'commerce',
  group: 'Commerce',
  sample: true,
  defaultSort: 'order',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'category', 'price', 'isSample', '_status'] },
  fields: [
    { type: 'row', fields: [{ name: 'name', type: 'text', required: true }, { name: 'price', label: 'Price (BDT)', type: 'number', min: 0, required: true, admin: { step: 1 }, validate: (value: unknown) => (Number.isInteger(value) && Number(value) >= 0) || 'Use whole taka.' }] },
    { type: 'row', fields: [{ name: 'category', type: 'text', required: true }, { name: 'categoryBn', label: 'Category (বাংলা)', type: 'text' }] },
    { name: 'text', label: 'Short description', type: 'textarea', required: true },
    { name: 'details', type: 'textarea' },
    {
      name: 'artwork',
      type: 'select',
      required: true,
      defaultValue: 'photo',
      options: [
        { value: 'photo', label: 'Product photo' },
        { value: 'cd', label: 'Illustrated CD' },
        { value: 'tee', label: 'Illustrated T-shirt' },
        { value: 'patch', label: 'Illustrated patch' },
      ],
    },
    { name: 'photos', type: 'upload', relationTo: 'media', hasMany: true, admin: { condition: (data) => data?.artwork === 'photo' } },
    { name: 'variants', type: 'join', collection: 'product-variants', on: 'product', admin: { defaultColumns: ['label', 'sku', 'stock', 'active'] } },
    slugField('name'),
    orderField,
  ],
})

export const ProductVariants: CollectionConfig = {
  slug: 'product-variants',
  labels: { singular: 'Variant', plural: 'Inventory' },
  defaultSort: 'sku',
  admin: { group: 'Commerce', useAsTitle: 'sku', defaultColumns: ['sku', 'product', 'label', 'stock', 'lowStockAt', 'active'], hidden: hiddenUnless('commerce') },
  access: { read: allow('commerce'), create: allow('commerce'), update: allow('commerce'), delete: allow('commerce') },
  hooks: { beforeDelete: [deleteUnsoldVariant], afterChange: [recordInitialStock, revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'product', type: 'relationship', relationTo: 'products', required: true, index: true },
    { type: 'row', fields: [{ name: 'sku', label: 'SKU', type: 'text', required: true, unique: true }, { name: 'label', label: 'Size or option', type: 'text', admin: { description: 'Leave empty when the product has only one version.' } }] },
    { type: 'row', fields: [
      { name: 'stock', type: 'number', required: true, min: 0, defaultValue: 0, access: { update: () => false }, admin: { description: 'After the first save, change stock with an inventory movement.' } },
      { name: 'lowStockAt', label: 'Warn when stock is at or below', type: 'number', min: 0, defaultValue: 5 },
    ] },
    { name: 'active', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    orderField,
  ],
}

export const InventoryMovements: CollectionConfig = {
  slug: 'inventory-movements',
  labels: { singular: 'Stock movement', plural: 'Stock movements' },
  defaultSort: '-createdAt',
  admin: { group: 'Commerce', defaultColumns: ['createdAt', 'variant', 'change', 'reason', 'order'], hidden: hiddenUnless('commerce') },
  access: { read: allow('commerce'), create: allow('commerce'), update: nobody, delete: nobody },
  hooks: { beforeChange: [applyMovement], afterChange: [revalidateAfterChange] },
  fields: [
    { name: 'variant', type: 'relationship', relationTo: 'product-variants', required: true, index: true },
    { name: 'change', type: 'number', required: true, validate: (value: unknown) => (Number.isInteger(value) && value !== 0) || 'Use a whole number, such as 20 or -1.' },
    { name: 'reason', type: 'select', required: true, defaultValue: 'RESTOCK', options: labels(['INITIAL', 'RESTOCK', 'ORDER', 'ORDER_RELEASED', 'RESERVATION_EXPIRED', 'RESERVED_AGAIN', 'CORRECTION', 'DAMAGED']) },
    { name: 'order', type: 'relationship', relationTo: 'orders', index: true, admin: { readOnly: true } },
    { name: 'note', type: 'text' },
    { name: 'stockAfter', type: 'number', admin: { readOnly: true } },
    { name: 'by', type: 'relationship', relationTo: 'users', admin: { readOnly: true } },
  ],
}

export const Orders: CollectionConfig = {
  slug: 'orders',
  defaultSort: '-createdAt',
  admin: { group: 'Commerce', useAsTitle: 'orderNumber', defaultColumns: ['orderNumber', 'createdAt', 'status', 'paymentStatus', 'total'], hidden: hiddenUnless('commerce') },
  // Orders are created only by the checkout service, which checks prices and stock.
  access: { read: allow('commerce'), create: nobody, update: allow('commerce'), delete: nobody },
  hooks: { beforeChange: [enforceOrderRules], afterChange: [syncPayments, queueOrderEmails] },
  fields: [
    { type: 'row', fields: [
      { name: 'status', type: 'select', required: true, defaultValue: 'PENDING', index: true, options: labels(ORDER_STATUSES) },
      { name: 'paymentStatus', type: 'select', required: true, defaultValue: 'UNPAID', index: true, options: labels(PAYMENT_STATUSES) },
      { name: 'paymentMethod', type: 'select', required: true, options: [{ value: 'COD', label: 'Cash on delivery' }, { value: 'SSLCOMMERZ', label: 'SSLCommerz' }], ...locked },
    ] },
    {
      name: 'customer',
      type: 'group',
      fields: [
        { type: 'row', fields: [{ name: 'name', type: 'text', required: true }, { name: 'phone', type: 'text', required: true }, { name: 'email', type: 'email' }] },
        { name: 'address', type: 'textarea', required: true },
        { type: 'row', fields: [{ name: 'city', type: 'text', required: true }, { name: 'zone', label: 'Delivery area', type: 'select', required: true, options: [{ value: 'inside', label: 'Inside the home city' }, { value: 'outside', label: 'Rest of Bangladesh' }] }] },
        { name: 'note', label: 'Delivery note', type: 'textarea' },
      ],
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      ...locked,
      fields: [
        { type: 'row', fields: [{ name: 'productName', type: 'text', required: true }, { name: 'variantLabel', type: 'text' }, { name: 'sku', type: 'text', required: true }] },
        { type: 'row', fields: [{ name: 'unitPrice', type: 'number', required: true }, { name: 'quantity', type: 'number', required: true }, { name: 'lineTotal', type: 'number', required: true }] },
        { type: 'row', fields: [{ name: 'product', type: 'relationship', relationTo: 'products' }, { name: 'variant', type: 'relationship', relationTo: 'product-variants' }] },
      ],
    },
    { type: 'row', fields: [
      { name: 'subtotal', type: 'number', required: true, ...locked },
      { name: 'deliveryCharge', type: 'number', required: true, ...locked },
      { name: 'total', label: 'Total (BDT)', type: 'number', required: true, ...locked },
    ] },
    { type: 'row', fields: [
      { name: 'reservationStatus', label: 'Stock', type: 'select', required: true, defaultValue: 'TAKEN', index: true, options: [
        { value: 'HELD', label: 'Held until the payment arrives' }, { value: 'TAKEN', label: 'Taken from stock for this order' },
        { value: 'EXPIRED', label: 'Payment time over, back in stock' }, { value: 'RETURNED', label: 'Order ended, back in stock' },
      ] satisfies { value: (typeof RESERVATION_STATUSES)[number]; label: string }[], ...locked },
      { name: 'reservationExpiresAt', label: 'Held until', type: 'date', index: true, ...locked, admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
      { name: 'reconciliation', label: 'Payment needs attention', type: 'select', required: true, defaultValue: 'NONE', index: true, options: [
        { value: 'NONE', label: 'No' }, { value: 'PAID_NO_STOCK', label: 'Paid late, and the stock is gone: refund or restock' },
        { value: 'PAID_AFTER_CANCEL', label: 'Paid after the order was cancelled: refund' }, { value: 'PAID_TWICE', label: 'Paid twice: refund one payment' }, { value: 'RESOLVED', label: 'Solved' },
      ] satisfies { value: (typeof RECONCILIATION_STATUSES)[number]; label: string }[], admin: { description: 'Choose "Solved" after you have refunded or delivered.' } },
    ] },
    { name: 'payments', type: 'join', collection: 'payments', on: 'order', admin: { defaultColumns: ['transactionId', 'attempt', 'method', 'amount', 'status', 'createdAt'] } },
    { name: 'emails', label: 'Emails to the customer', type: 'join', collection: 'order-emails', on: 'order', admin: { defaultColumns: ['kind', 'status', 'attempts', 'sentAt'] } },
    { name: 'staffNotes', type: 'textarea' },
    { name: 'orderNumber', type: 'text', required: true, unique: true, index: true, ...locked, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'containsSamples', type: 'checkbox', defaultValue: false, ...locked, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'notificationStatus', type: 'select', defaultValue: 'NOT_SENT', options: labels(['NOT_SENT', 'NOT_CONFIGURED', 'SENT', 'FAILED']), ...locked, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'publicToken', type: 'text', required: true, unique: true, index: true, admin: { hidden: true }, access: { read: nobody, update: nobody } },
    { name: 'submissionKey', type: 'text', required: true, unique: true, index: true, admin: { hidden: true }, access: { read: nobody, update: nobody } },
    { name: 'stockReleased', type: 'checkbox', defaultValue: false, admin: { hidden: true }, access: { update: nobody } },
  ],
}

export const Payments: CollectionConfig = {
  slug: 'payments',
  defaultSort: '-createdAt',
  admin: { group: 'Commerce', useAsTitle: 'transactionId', defaultColumns: ['transactionId', 'order', 'method', 'amount', 'status'], hidden: hiddenUnless('commerce') },
  access: { read: ({ req }) => hasArea(req.user, 'commerce'), create: nobody, update: nobody, delete: nobody },
  fields: [
    { name: 'order', type: 'relationship', relationTo: 'orders', required: true, index: true },
    { name: 'method', type: 'select', required: true, options: ['COD', 'SSLCOMMERZ'] },
    { name: 'status', type: 'select', required: true, defaultValue: 'UNPAID', options: labels(PAYMENT_STATUSES) },
    { name: 'amount', type: 'number', required: true },
    { name: 'currency', type: 'text', required: true, defaultValue: 'BDT' },
    { name: 'transactionId', type: 'text', required: true, unique: true, index: true },
    { name: 'attempt', type: 'number', required: true, defaultValue: 1 },
    { name: 'gatewayReference', type: 'text' },
    { name: 'gatewayResult', type: 'json', access: { read: allowField('owner') }, admin: { components: { Field: '/components/admin/PlainJson#PlainJson' } } },
    { name: 'verifiedAt', type: 'date' },
  ],
}

/** Every customer email waits here first, so a mail problem can never undo an order and a restart loses nothing. */
export const OrderEmails: CollectionConfig = {
  slug: 'order-emails',
  labels: { singular: 'Customer email', plural: 'Customer emails' },
  defaultSort: '-createdAt',
  admin: { group: 'Commerce', useAsTitle: 'key', defaultColumns: ['order', 'kind', 'status', 'attempts', 'sentAt'], hidden: hiddenUnless('commerce') },
  access: { read: allow('commerce'), create: nobody, update: nobody, delete: nobody },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true, admin: { hidden: true } },
    { name: 'order', type: 'relationship', relationTo: 'orders', index: true },
    { name: 'kind', type: 'select', required: true, options: labels(ORDER_EMAILS) },
    { name: 'status', type: 'select', required: true, defaultValue: 'QUEUED', index: true, options: labels(['QUEUED', 'SENDING', 'SENT', 'FAILED', 'SKIPPED']) },
    { name: 'attempts', type: 'number', required: true, defaultValue: 0 },
    { name: 'nextAttemptAt', type: 'date', index: true },
    { name: 'sentAt', type: 'date' },
    { name: 'problem', type: 'text' },
  ],
}
