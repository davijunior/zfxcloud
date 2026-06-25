import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto'

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derivedKey = scryptSync(password, salt, 64)
  return `${salt}:${derivedKey.toString('hex')}`
}

export function verifyPassword(password: string, hash: string): boolean {
  const [salt, stored] = hash.split(':')
  if (!salt || !stored) return false
  try {
    const derivedKey = scryptSync(password, salt, 64)
    const storedBuffer = Buffer.from(stored, 'hex')
    return timingSafeEqual(derivedKey, storedBuffer)
  } catch {
    return false
  }
}
