import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto'

import { Secret, TOTP } from 'otpauth'

import { env } from '@/lib/env'

const key = Buffer.from(hkdfSync('sha256', env.MFA_ENCRYPTION_KEY ?? env.PAYLOAD_SECRET, '', 'bagdhara-mfa-v1', 32))

/** AES-256-GCM. The account is part of the seal, so a secret cannot be moved to another account. */
export function seal(text: string, userId: number) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv).setAAD(Buffer.from(String(userId)))
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return ['v1', iv, cipher.getAuthTag(), body].map((part) => (typeof part === 'string' ? part : part.toString('base64url'))).join('.')
}

/** Returns null when the key has changed or the text was altered. */
export function unseal(sealed: string, userId: number) {
  try {
    const [version, iv, tag, body] = sealed.split('.')
    if (version !== 'v1') return null
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv!, 'base64url'), { authTagLength: 16 }).setAAD(Buffer.from(String(userId))).setAuthTag(Buffer.from(tag!, 'base64url'))
    return Buffer.concat([decipher.update(Buffer.from(body!, 'base64url')), decipher.final()]).toString('utf8')
  } catch {
    return null
  }
}

const PERIOD = 30
export const newSecret = () => new Secret({ size: 20 }).base32
const totp = (secret: string, label = '') => new TOTP({ issuer: 'Bagdhara', label, algorithm: 'SHA1', digits: 6, period: PERIOD, secret })
export const setupLink = (secret: string, email: string) => totp(secret, email).toString()

/** The time step of a correct code, or null. One step early or late is accepted for clocks that differ a little. */
export function matchingStep(secret: string, code: string, now = Date.now()) {
  if (!/^\d{6}$/.test(code)) return null
  const delta = totp(secret).validate({ token: code, timestamp: now, window: 1 })
  return delta === null ? null : Math.floor(now / 1000 / PERIOD) + delta
}

// No 0, 1, I, L, O or U, so a printed code cannot be misread. 16 characters carry 78 bits.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ'
export function newRecoveryCodes(count = 10) {
  return Array.from({ length: count }, () => {
    let code = ''
    while (code.length < 16) for (const byte of randomBytes(24)) if (byte < 240 && code.length < 16) code += ALPHABET[byte % ALPHABET.length]
    return code.match(/.{4}/g)!.join('-')
  })
}
/** The codes are long and random, so a plain hash is enough. It works without the encryption key on purpose: a lost key must not lock everyone out. */
export const hashRecoveryCode = (code: string, userId: number) =>
  createHash('sha256').update(`${userId}:${code.toUpperCase().replace(/[^0-9A-Z]/g, '')}`).digest('hex')
