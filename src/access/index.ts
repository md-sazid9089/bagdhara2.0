import type { Access, FieldAccess, Where } from 'payload'

import { env } from '@/lib/env'

export const ROLES = ['OWNER', 'MANAGER', 'CONTENT_EDITOR', 'SHOP_MANAGER'] as const
export type Role = (typeof ROLES)[number]

/** Who may work in each area. OWNER is always allowed. */
export const AREAS = {
  content: ['MANAGER', 'CONTENT_EDITOR'],
  events: ['MANAGER'],
  commerce: ['MANAGER', 'SHOP_MANAGER'],
  audience: ['MANAGER'],
  owner: [],
} as const satisfies Record<string, readonly Role[]>
export type Area = keyof typeof AREAS

type MaybeUser = { role?: string | null } | null | undefined

export function hasArea(user: unknown, area: Area): boolean {
  const role = (user as MaybeUser)?.role
  return role === 'OWNER' || (AREAS[area] as readonly string[]).includes(role ?? '')
}

export const allow =
  (area: Area): Access =>
  ({ req }) =>
    hasArea(req.user, area)

export const allowField =
  (area: Area): FieldAccess =>
  ({ req }) =>
    hasArea(req.user, area)

export const nobody = () => false

export const isStaff: Access = ({ req }) => Boolean(req.user)

/** Staff of the area read everything. Everyone else reads published records only. */
export const publishedOr =
  (area: Area, extra?: () => Where): Access =>
  ({ req }) => {
    if (hasArea(req.user, area)) return true
    const published: Where = { _status: { equals: 'published' } }
    return extra ? { and: [published, extra()] } : published
  }

/** Sample records are visible to the public only while DEMO_CONTENT is on. */
export const samplesHidden = (): Where =>
  env.DEMO_CONTENT ? {} : { isSample: { not_equals: true } }

/** Keeps an area out of the admin menu for people who cannot use it. */
export const hiddenUnless =
  (area: Area) =>
  ({ user }: { user: unknown }) =>
    !hasArea(user, area)
