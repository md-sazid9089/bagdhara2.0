import Link from 'next/link'

import { SimplePage } from '@/components/layout/SimplePage'

export default function NotFound() {
  return <SimplePage><h1>This page is not here</h1><p className="lede tw:!my-6">The link may be old, or the address may have a typing mistake.</p><Link className="btn" href="/">Go to the home page</Link></SimplePage>
}
