import { Heading } from '@/components/shared/Heading'
import type { SiteContent } from '@/types/content'

import { BookingForm } from './BookingForm'

export function Booking({ copy, contact, demo }: { copy: SiteContent['copy']['booking']; contact: SiteContent['settings']['contact']; demo: boolean }) {
  return (
    <section className="sec book" id="booking">
      <div className="lay">
        <div>
          <Heading en={copy.en} bn={copy.bn} className="stack" />
          <p className="lede">{copy.lede}</p>
          {(contact.phone || contact.whatsapp || contact.email) && (
            <dl className="calls">
              {contact.phone && <><dt>Phone</dt><dd><a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>{contact.phone}</a></dd></>}
              {contact.whatsapp && <><dt>WhatsApp</dt><dd><a href={`https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener">{contact.whatsapp}</a></dd></>}
              {contact.email && <><dt>Email</dt><dd><a href={`mailto:${contact.email}`}>{contact.email}</a></dd></>}
            </dl>
          )}
        </div>
        <BookingForm demo={demo} />
      </div>
    </section>
  )
}
