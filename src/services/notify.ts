import type { Payload } from 'payload'

import { emailConfigured } from '@/lib/env'

export type NotificationStatus = 'NOT_CONFIGURED' | 'SENT' | 'FAILED'

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

/** Sends plain rows of information to the band. Never throws: the record is already stored. */
export async function notifyBand(payload: Payload, subject: string, rows: [string, unknown][]): Promise<NotificationStatus> {
  if (!emailConfigured) return 'NOT_CONFIGURED'
  try {
    const { notificationEmail } = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    if (!notificationEmail) return 'NOT_CONFIGURED'
    const filled = rows.filter(([, value]) => value !== undefined && value !== null && value !== '')
    await payload.sendEmail({
      to: notificationEmail,
      subject: subject.replace(/[\r\n]+/g, ' '),
      text: filled.map(([label, value]) => `${label}: ${value}`).join('\n'),
      html: `<table>${filled.map(([label, value]) => `<tr><th align="left">${escapeHtml(label)}</th><td>${escapeHtml(String(value))}</td></tr>`).join('')}</table>`,
    })
    return 'SENT'
  } catch (error) {
    payload.logger.error({ err: error }, 'Notification email failed')
    return 'FAILED'
  }
}
