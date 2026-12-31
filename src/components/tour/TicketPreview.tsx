'use client'

import { useRef, useState, type FormEvent, type Ref } from 'react'

import { TicketFan } from '@/components/artwork/TicketFan'
import { CloseButton, Modal, type ModalHandle } from '@/components/shared/Modal'
import { isBangladeshiMobile } from '@/lib/rules'
import type { Concert } from '@/types/content'

import { concertDate } from './Tour'

/** The ticket design for sample concerts. It books nothing and says so. */
export function TicketPreview({ ref, concert }: { ref: Ref<ModalHandle>; concert: Concert | null }) {
  const [quantity, setQuantity] = useState(2)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const phone = useRef<HTMLInputElement>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const ok = isBangladeshiMobile(phone.current!.value)
    setMessage({ ok, text: ok ? 'Design sample. No ticket was booked and no money moved.' : 'Enter an 11-digit mobile number, such as 01XXXXXXXXX.' })
    if (!ok) phone.current!.focus()
  }

  return (
    <Modal ref={ref} kind="sheet" className="sheet" aria-labelledby="t-city" onClosed={() => setMessage(null)}>
      <div className="stub"><TicketFan /><p lang="bn" aria-hidden="true">{concert?.city.bn}</p></div>
      <div className="main">
        <div className="hd">
          <div><h2 id="t-city">{concert?.city.en}</h2><p>{concert && `${concertDate(concert.date)}, ${concert.venue}`}</p></div>
          <CloseButton />
        </div>
        <form noValidate onSubmit={submit}>
          <fieldset><legend>Ticket type</legend><div className="opts">
            <label><input type="radio" name="type" defaultChecked />General</label>
            <label><input type="radio" name="type" />VIP soundcheck</label>
          </div></fieldset>
          <div className="pair">
            <div>
              <span className="lab" id="q-l">How many</span>
              <div className="qty" role="group" aria-labelledby="q-l">
                <button type="button" aria-label="One fewer" disabled={quantity < 2} onClick={() => setQuantity(quantity - 1)}>−</button>
                <output aria-live="polite">{quantity}</output>
                <button type="button" aria-label="One more" disabled={quantity > 5} onClick={() => setQuantity(quantity + 1)}>+</button>
              </div>
            </div>
            <label className="f">Mobile number<input ref={phone} type="tel" autoComplete="tel" aria-describedby="t-err" aria-invalid={message && !message.ok ? true : undefined} /></label>
          </div>
          <p className="err" id="t-err">{message && !message.ok && message.text}</p>
          <fieldset><legend>How you will pay</legend><div className="opts">
            <label><input type="radio" name="pay" defaultChecked />bKash</label>
            <label><input type="radio" name="pay" />Nagad</label>
            <label><input type="radio" name="pay" />Card</label>
          </div></fieldset>
          <button className="btn">Get tickets</button>
          <p className="msg" role="status">{message?.ok && message.text}</p>
        </form>
      </div>
    </Modal>
  )
}
