import config from '@payload-config'
import '@payloadcms/next/css'
import { handleServerFunctions, RootLayout } from '@payloadcms/next/layouts'
import { headers } from 'next/headers'
import { getPayload, type CollectionSlug, type ServerFunctionClient } from 'payload'
import type { ReactNode } from 'react'

import { publishingProblems } from '@/services/scheduling'

import { importMap } from './admin/importMap.js'
import '@/styles/admin.css'

async function scheduleProblem({ name, args }: Parameters<ServerFunctionClient>[0]): Promise<string | null> {
  const { doc, type, date, deleteID } = args as { doc?: { relationTo: CollectionSlug; value: string | number }; type?: string; date?: unknown; deleteID?: unknown }
  if (name !== 'schedule-publish' || deleteID || !doc || !date || type === 'unpublish') return null
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return null // Payload refuses this itself
  const problems = await publishingProblems(payload, doc.relationTo, Number(doc.value), user)
  return problems.length ? `Not scheduled. Save the draft with these corrections first. ${problems.join(' ')}` : null
}

const serverFunction: ServerFunctionClient = async function (args) {
  'use server'
  // Payload would accept an incomplete draft here and fail silently at the chosen time.
  const problem = await scheduleProblem(args)
  if (problem) return { error: problem }
  return handleServerFunctions({ ...args, config, importMap })
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>
      {children}
    </RootLayout>
  )
}
