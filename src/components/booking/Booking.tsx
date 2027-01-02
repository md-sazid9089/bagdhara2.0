import type { SiteContent } from '@/types/content'

import { BookingLetter } from './BookingLetter'

/** The end of the journey: an invitation written as a letter, in an envelope addressed to the band. */
export function Booking({ copy, contact, demo }: { copy: SiteContent['copy']['booking']; contact: SiteContent['settings']['contact']; demo: boolean }) {
  return (
    <section className="sec book" id="booking">
      <BookingLetter copy={copy} contact={contact} demo={demo} />
    </section>
  )
}
