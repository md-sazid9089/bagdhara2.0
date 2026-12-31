import { keepWhileUsed } from '@/hooks/references'

import { bilingual, contentCollection, orderField, slugField, streamingLinks } from './shared'

export const YOUTUBE_ID = /^[\w-]{11}$/
export const youtubeField = {
  name: 'youtubeId',
  label: 'YouTube video ID',
  type: 'text' as const,
  validate: (value: unknown) => !value || YOUTUBE_ID.test(String(value)) || 'Use the 11 characters after "watch?v=" in the link.',
}
const durationField = {
  name: 'duration',
  type: 'text' as const,
  validate: (value: unknown) => !value || /^\d{1,2}:\d{2}$/.test(String(value)) || 'Use minutes and seconds, such as 4:13.',
}

export const Albums = contentCollection({
  slug: 'albums',
  beforeDelete: [keepWhileUsed([{ collection: 'tracks', fields: ['album'], label: 'song', title: 'title' }])],
  group: 'Music',
  defaultSort: 'order',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'year', 'featured', '_status'] },
  fields: [
    bilingual('title', 'Title', { required: true }),
    { name: 'year', type: 'number' },
    { name: 'note', label: 'Introduction', type: 'textarea' },
    { type: 'row', fields: [{ name: 'cover', type: 'upload', relationTo: 'media', required: true }, { name: 'disc', label: 'Disc artwork', type: 'upload', relationTo: 'media' }] },
    { name: 'featured', label: 'Show on the home page', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    streamingLinks,
    slugField(),
    orderField,
  ],
})

export const Tracks = contentCollection({
  slug: 'tracks',
  group: 'Music',
  defaultSort: 'order',
  admin: { useAsTitle: 'title', defaultColumns: ['order', 'title', 'album', 'duration', '_status'] },
  fields: [
    bilingual('title', 'Title', { required: true }),
    { name: 'album', type: 'relationship', relationTo: 'albums', required: true, index: true },
    durationField,
    {
      name: 'audio',
      type: 'upload',
      relationTo: 'media',
      filterOptions: { mimeType: { contains: 'audio' } },
      admin: { description: 'Upload only recordings the band has the right to publish. Without a file, the player uses the official YouTube video.' },
    },
    youtubeField,
    streamingLinks,
    slugField(),
    orderField,
  ],
})

export const LiveVideos = contentCollection({
  slug: 'live-videos',
  group: 'Website',
  defaultSort: 'order',
  admin: { useAsTitle: 'title', defaultColumns: ['order', 'title', 'youtubeId', '_status'] },
  fields: [
    bilingual('title', 'Title', { required: true }),
    { ...youtubeField, required: true },
    durationField,
    { name: 'photo', type: 'upload', relationTo: 'media', required: true },
    slugField(),
    orderField,
  ],
})
