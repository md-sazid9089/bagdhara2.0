import type { OrderEmail } from '@/lib/constants'
import { env } from '@/lib/env'
import { taka } from '@/lib/rules'
import type { Order } from '@/types/payload'

type Contact = { phone?: string | null; whatsapp?: string | null; email?: string | null }

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

/** The same words as on the order page, and always from the current state of the order. */
function paymentLine({ paymentMethod, paymentStatus }: Pick<Order, 'paymentMethod' | 'paymentStatus'>) {
  if (paymentStatus === 'PAID') return 'Paid'
  if (paymentStatus === 'REFUNDED') return 'Refunded'
  if (paymentMethod === 'COD') return 'Cash on delivery'
  return 'Not paid yet'
}

function words(kind: OrderEmail, order: Order): { subject: string; heading: string; text: string } {
  const number = order.orderNumber
  const unpaid = order.paymentMethod === 'SSLCOMMERZ' && order.paymentStatus !== 'PAID' && order.paymentStatus !== 'REFUNDED'
  switch (kind) {
    case 'RECEIVED':
      return unpaid
        ? { subject: `We have your order ${number}`, heading: 'We have your order', text: 'The payment is still missing. Open your order to pay or to see its status.' }
        : { subject: `We have your order ${number}`, heading: 'We have your order', text: order.paymentMethod === 'COD' ? 'We will call you to confirm it. You pay when it arrives.' : 'Your payment has arrived. We will call you to confirm the order.' }
    case 'CONFIRMED': return { subject: `Your order ${number} is confirmed`, heading: 'Your order is confirmed', text: 'We are getting it ready and will write again when it is on its way.' }
    case 'PAID':
      if (order.status === 'CANCELLED') return { subject: `Your payment for order ${number}`, heading: 'Your payment arrived late', text: 'The order had already been cancelled when your payment arrived. We will contact you about a refund.' }
      if (order.reconciliation === 'PAID_NO_STOCK') return { subject: `Your payment for order ${number}`, heading: 'We have your payment', text: 'It arrived after the time to pay was over, and something in your order has sold out since. We will contact you about a refund or a later delivery.' }
      return { subject: `We have your payment for order ${number}`, heading: 'We have your payment', text: 'Thank you. Your payment is complete.' }
    case 'SHIPPED': return { subject: `Your order ${number} is on its way`, heading: 'Your order is on its way', text: order.paymentMethod === 'COD' && order.paymentStatus !== 'PAID' ? `Please have ${taka(order.total)} ready when it arrives.` : 'There is nothing left to pay.' }
    case 'DELIVERED': return { subject: `Your order ${number} has been delivered`, heading: 'Your order has been delivered', text: 'Thank you for your support.' }
    case 'CANCELLED': return { subject: `Your order ${number} is cancelled`, heading: 'Your order is cancelled', text: order.paymentStatus === 'PAID' ? 'You have already paid, so we will contact you about a refund.' : 'You do not have to pay anything.' }
  }
}

// Mail programs ignore web fonts, so these name the Bengali fonts that phones and computers bring along.
const FONT = "Archivo, 'Noto Sans Bengali', 'Hind Siliguri', 'Kohinoor Bangla', 'Bangla Sangam MN', 'Nirmala UI', Vrinda, Helvetica, Arial, sans-serif"

export function renderOrderEmail(kind: OrderEmail, order: Order, contact: Contact) {
  const { subject, heading, text } = words(kind, order)
  const link = `${env.NEXT_PUBLIC_SITE_URL}/order/${order.publicToken}`
  const items = order.items.map((item) => ({ name: `${item.quantity} × ${item.productName}${item.variantLabel ? `, ${item.variantLabel}` : ''}`, total: taka(item.lineTotal) }))
  const sums: [string, string][] = [['Subtotal', taka(order.subtotal)], ['Delivery', taka(order.deliveryCharge)], ['Total', taka(order.total)]]
  const support = ([['Phone', contact.phone], ['WhatsApp', contact.whatsapp], ['Email', contact.email]] as const).filter((entry): entry is [typeof entry[0], string] => Boolean(entry[1]))
  const sample = order.containsSamples ? 'This is a development order with sample products. It will not be delivered.' : ''

  const e = escapeHtml
  const row = (left: string, right: string, style = '') => `<tr><td style="padding:10px 12px 10px 0;border-bottom:1px solid #cfc9ac;${style}">${e(left)}</td><td align="right" style="padding:10px 0;border-bottom:1px solid #cfc9ac;white-space:nowrap;${style}">${e(right)}</td></tr>`
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${e(subject)}</title></head>
<body style="margin:0;padding:0;background:#f3eed6;color:#0f1d19;font-family:${FONT.replaceAll('"', "'")};font-size:16px;line-height:1.55">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3eed6"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="background:#0f1d19;color:#dde08f;padding:22px 24px;border-bottom:6px solid #a1262d;font-size:26px;font-weight:800">Bagdhara</td></tr>
<tr><td style="padding:28px 24px 8px">
<h1 style="margin:0 0 12px;font-size:27px;line-height:1.25">${e(heading)}</h1>
<p style="margin:0 0 6px">${e(order.customer.name)}, ${e(text.charAt(0).toLowerCase() + text.slice(1))}</p>
${sample ? `<p style="margin:12px 0 0;color:#a1262d;font-weight:700">${e(sample)}</p>` : ''}
</td></tr>
<tr><td style="padding:12px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:16px">
${row('Order', order.orderNumber, 'font-weight:700;')}
${row('Payment', paymentLine(order))}
${items.map((item) => row(item.name, item.total)).join('\n')}
${sums.map(([label, value]) => row(label, value, label === 'Total' ? 'font-weight:800;font-size:19px;' : '')).join('\n')}
</table>
</td></tr>
<tr><td style="padding:14px 24px 30px">
<a href="${e(link)}" style="display:inline-block;background:#a1262d;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 22px">See your order</a>
${support.length ? `<p style="margin:24px 0 0">Questions? ${support.map(([label, value]) => `${label}: ${e(value)}`).join('<br>')}</p>` : ''}
<p style="margin:18px 0 0;font-size:14px;color:#4a5a50">Keep this email to yourself. Anyone with the link can see the order.</p>
</td></tr></table></td></tr></table></body></html>`

  const plain = [
    'Bagdhara', '', heading, '', `${order.customer.name}, ${text.charAt(0).toLowerCase()}${text.slice(1)}`, ...(sample ? ['', sample] : []), '',
    `Order: ${order.orderNumber}`, `Payment: ${paymentLine(order)}`, '',
    ...items.map((item) => `${item.name}: ${item.total}`), '', ...sums.map(([label, value]) => `${label}: ${value}`), '',
    `See your order: ${link}`, ...(support.length ? ['', 'Questions?', ...support.map(([label, value]) => `${label}: ${value}`)] : []),
  ].join('\n')
  return { subject, html, text: plain }
}
