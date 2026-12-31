import { createHmac, createHash, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { sessionSecret } from './settings'

export const COOKIE = 'rajdrives_owner'
export const MAX_AGE = 60 * 60 * 24 * 365

export const ownerPassword = () =>
  process.env.OWNER_PASSWORD || (process.env.NODE_ENV === 'production' ? null : 'rajdrives123')

const digest = (s: string) => createHash('sha256').update(s).digest()
export const safeEqual = (a: string, b: string) => timingSafeEqual(digest(a), digest(b))

// The password is part of the signature, so changing it logs every device out.
export async function makeSession() {
  const exp = String(Date.now() + MAX_AGE * 1000)
  const secret = process.env.SESSION_SECRET || (await sessionSecret())
  return `${exp}.${createHmac('sha256', secret).update(`${exp}.${ownerPassword()}`).digest('hex')}`
}

export async function isOwner() {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token || !ownerPassword()) return false
  const [exp, sig] = token.split('.')
  if (!sig || Number(exp) < Date.now()) return false
  const secret = process.env.SESSION_SECRET || (await sessionSecret())
  return safeEqual(sig, createHmac('sha256', secret).update(`${exp}.${ownerPassword()}`).digest('hex'))
}
