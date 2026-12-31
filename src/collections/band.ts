import { bilingual, contentCollection, focusField, orderField, slugField } from './shared'

export const BandMembers = contentCollection({
  slug: 'band-members',
  group: 'Website',
  defaultSort: 'order',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'role', 'character', '_status'] },
  fields: [
    { name: 'name', type: 'text', required: true },
    bilingual('role', 'Role', { required: true }),
    { name: 'bio', label: 'Short biography', type: 'textarea', required: true },
    {
      name: 'character',
      label: 'Cartoon character',
      type: 'select',
      required: true,
      options: [
        { value: 'lime', label: 'Lime (singer)' },
        { value: 'purple', label: 'Purple (guitarist)' },
        { value: 'cyan', label: 'Cyan (bassist)' },
        { value: 'yellow', label: 'Yellow (drummer)' },
        { value: 'pink', label: 'Pink (keyboardist)' },
      ],
    },
    { name: 'photo', type: 'upload', relationTo: 'media', required: true },
    focusField(),
    slugField('name'),
    orderField,
  ],
})

export const StoryMilestones = contentCollection({
  slug: 'story-milestones',
  labels: { singular: 'Story milestone', plural: 'Story' },
  group: 'Website',
  defaultSort: 'order',
  admin: { useAsTitle: 'title', defaultColumns: ['year', 'title', '_status'] },
  fields: [
    { name: 'year', type: 'number', required: true },
    bilingual('title', 'Title', { required: true }),
    bilingual('text', 'Story', { required: true, long: true }),
    {
      type: 'row',
      fields: [
        { name: 'bigPhoto', label: 'Large photo', type: 'upload', relationTo: 'media', required: true },
        { name: 'smallPhoto', label: 'Small photo', type: 'upload', relationTo: 'media', required: true },
      ],
    },
    { type: 'row', fields: [focusField('bigFocus'), focusField('smallFocus')] },
    { name: 'smallZoom', label: 'Small photo zoom (%)', type: 'number', min: 100, max: 200 },
    orderField,
  ],
})
