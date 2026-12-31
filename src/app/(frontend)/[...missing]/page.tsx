import { notFound } from 'next/navigation'

/** Gives unknown addresses the site's own 404 page. */
export default function Missing() {
  notFound()
}
