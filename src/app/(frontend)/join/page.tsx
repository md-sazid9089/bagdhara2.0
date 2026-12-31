import type { Metadata } from 'next'

import { SimplePage } from '@/components/layout/SimplePage'
import { JoinForm } from '@/components/layout/JoinForm'

export const metadata: Metadata = { title: 'Hear about new shows', description: 'Get an email when Bagdhara announces a new show or a new song.', alternates: { canonical: '/join' } }

export default function JoinPage() {
  return <SimplePage><h1>Hear about new shows</h1><p className="lede tw:!mt-4">Leave your email address. We write when there is a new show or a new song.</p><JoinForm /></SimplePage>
}
