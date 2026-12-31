import type { Field, GlobalConfig } from 'payload'

import { allow, allowField, hiddenUnless, type Area } from '@/access'
import { bilingual, httpsUrl } from '@/collections/shared'
import { revalidateGlobal } from '@/hooks/revalidate'

const siteGlobal = (slug: string, label: string, group: string, fields: Field[], area: Area = 'content'): GlobalConfig => ({
  slug,
  label,
  admin: { group, hidden: hiddenUnless(area) },
  access: { read: () => true, update: allow(area), readVersions: allow(area) },
  versions: { max: 25 },
  hooks: { afterChange: [revalidateGlobal] },
  fields,
})

export const HeroSettings = siteGlobal('hero', 'Hero', 'Website', [
  {
    name: 'signs',
    label: 'Painted signs on the train (বাংলা)',
    type: 'group',
    fields: [
      { type: 'row', fields: [{ name: 'left', type: 'text', required: true }, { name: 'middle', type: 'text', required: true }, { name: 'right', type: 'text', required: true }] },
    ],
  },
])

export const SectionCopy = siteGlobal('section-copy', 'Section texts', 'Website', [
  { name: 'tour', type: 'group', fields: [bilingual('heading', 'Heading'), { name: 'sampleNote', type: 'textarea' }] },
  { name: 'lineup', type: 'group', fields: [bilingual('heading', 'Heading')] },
  { name: 'story', type: 'group', fields: [bilingual('heading', 'Heading')] },
  { name: 'live', type: 'group', fields: [bilingual('heading', 'Heading'), { name: 'note', type: 'textarea' }] },
  { name: 'merch', type: 'group', fields: [bilingual('heading', 'Heading')] },
  { name: 'booking', type: 'group', fields: [bilingual('heading', 'Heading'), { name: 'lede', label: 'Introduction', type: 'textarea' }] },
  { name: 'footer', type: 'group', fields: [{ name: 'motto', label: 'Motto (বাংলা)', type: 'text' }, { name: 'line', label: 'Small print', type: 'text' }] },
])

export const Navigation = siteGlobal('navigation', 'Navigation', 'Website', [
  {
    name: 'items',
    type: 'array',
    maxRows: 8,
    fields: [
      { type: 'row', fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'labelBn', label: 'Label (বাংলা)', type: 'text' },
        { name: 'section', type: 'select', required: true, options: ['music', 'tour', 'lineup', 'story', 'live', 'merch', 'booking'] },
      ] },
    ],
  },
])

export const SiteSettings = siteGlobal('site-settings', 'Website settings', 'Website', [
  { type: 'row', fields: [{ name: 'title', type: 'text', required: true }, { name: 'allowIndexing', label: 'Let search engines list the site', type: 'checkbox', defaultValue: false }] },
  { name: 'description', type: 'textarea', required: true },
  { name: 'socialLinks', type: 'array', fields: [{ type: 'row', fields: [{ name: 'platform', type: 'text', required: true }, { name: 'url', label: 'Link', type: 'text', required: true, validate: httpsUrl }] }] },
  { name: 'team', label: 'Behind the scenes', type: 'array', fields: [{ type: 'row', fields: [{ name: 'name', type: 'text', required: true }, { name: 'text', label: 'What they do', type: 'text', required: true }] }] },
  {
    name: 'contact',
    label: 'Public booking contact',
    type: 'group',
    fields: [
      { type: 'row', fields: [{ name: 'phone', type: 'text' }, { name: 'whatsapp', type: 'text' }, { name: 'email', type: 'email' }] },
    ],
  },
  {
    name: 'notificationEmail',
    label: 'Send booking and order notices to',
    type: 'email',
    access: { read: allowField('content') },
    admin: { description: 'Not shown on the website.' },
  },
])

export const PlayerSettings = siteGlobal('player-settings', 'Player settings', 'Music', [
  { name: 'startTrack', label: 'Song waiting in the player', type: 'relationship', relationTo: 'tracks' },
  { name: 'autoplay', label: 'Try to start the song on arrival', type: 'checkbox', defaultValue: true, admin: { description: 'Browsers often block this until the visitor interacts. It uses uploaded audio only.' } },
  { type: 'row', fields: [
    { name: 'volume', label: 'Volume for the song that starts by itself', type: 'number', min: 0, max: 1, defaultValue: 0.3, required: true, admin: { step: 0.1 } },
    { name: 'songVolume', label: 'Volume for songs a visitor picks', type: 'number', min: 0, max: 1, defaultValue: 1, required: true, admin: { step: 0.1 } },
  ] },
])

const wholeTaka = (value: unknown) => value === null || value === undefined || (Number.isInteger(value) && Number(value) >= 0) || 'Use whole taka.'

export const ShopSettings = siteGlobal('shop-settings', 'Shop settings', 'Commerce', [
  { name: 'checkoutOpen', label: 'Accept orders', type: 'checkbox', defaultValue: false },
  { type: 'row', fields: [{ name: 'deliveryInside', label: 'Delivery inside the home city (BDT)', type: 'number', min: 0, validate: wholeTaka }, { name: 'deliveryOutside', label: 'Delivery to the rest of Bangladesh (BDT)', type: 'number', min: 0, validate: wholeTaka }] },
  { name: 'homeCity', type: 'text', defaultValue: 'Chattogram' },
  { name: 'priceNote', label: 'Note under sample prices', type: 'text' },
  { name: 'bagNote', label: 'Note in the bag while the shop is closed', type: 'textarea' },
], 'commerce')

export const PressKit = siteGlobal('press-kit', 'Press kit', 'Website', [
  { name: 'intro', type: 'textarea' },
  { name: 'biography', label: 'Biography (English)', type: 'textarea' },
  { name: 'biographyBn', label: 'Biography (বাংলা)', type: 'textarea' },
  { name: 'selectedTracks', type: 'relationship', relationTo: 'tracks', hasMany: true },
  { name: 'videos', type: 'relationship', relationTo: 'live-videos', hasMany: true },
])
