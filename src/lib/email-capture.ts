import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { EmailAdapter } from 'payload'

/** Writes each email to a folder, for local development and tests. Nothing leaves this machine. */
export const captureAdapter = (folder: string): EmailAdapter<void> => () => ({
  name: 'capture',
  defaultFromAddress: 'bagdhara@localhost.invalid',
  defaultFromName: 'Bagdhara',
  sendEmail: async (message) => {
    await mkdir(folder, { recursive: true })
    const name = path.join(folder, `${Date.now()}-${randomUUID().slice(0, 8)}`)
    await writeFile(`${name}.json`, JSON.stringify(message, null, 2))
    if (message.html) await writeFile(`${name}.html`, String(message.html))
  },
})
