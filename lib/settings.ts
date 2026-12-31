import { randomBytes } from 'node:crypto'
import type { Place } from './core'
import { q } from './db'

export type Business = { phone: string; whatsapp: string; officeLabel: string; officeLat: number; officeLon: number; popular: Place[] }

// Placeholders until the owner fills in Settings.
const DEFAULTS: Business = {
  phone: '919000000000', whatsapp: '919000000000',
  officeLabel: 'Tandur, Telangana', officeLat: 17.2509, officeLon: 77.5841,
  popular: [
    { label: 'Hyderabad', lat: 17.385, lon: 78.4867 },
    { label: 'Hyderabad Airport', lat: 17.2403, lon: 78.4294 },
    { label: 'Vikarabad', lat: 17.3381, lon: 77.9044 },
    { label: 'Kalaburagi', lat: 17.3297, lon: 76.8343 },
    { label: 'Bidar', lat: 17.9104, lon: 77.5199 },
    { label: 'Srisailam', lat: 16.074, lon: 78.868 },
  ],
}

export async function getSetting(key: string) {
  const [r] = await q<{ value: string }>(`select value from settings where key = $1`, [key])
  return r?.value
}

export async function setSetting(key: string, value: string) {
  await q(`insert into settings(key, value) values ($1,$2) on conflict (key) do update set value = excluded.value`, [key, value])
}

/** Stored once, then stable: used for secrets generated on first run. */
export async function getOrCreate(key: string, make: () => string) {
  const found = await getSetting(key)
  if (found) return found
  await q(`insert into settings(key, value) values ($1,$2) on conflict do nothing`, [key, make()])
  return (await getSetting(key))!
}

export const sessionSecret = () => getOrCreate('session_secret', () => randomBytes(32).toString('hex'))

export async function getBusiness(): Promise<Business> {
  const v = await getSetting('business')
  return { ...DEFAULTS, ...(v ? JSON.parse(v) : {}) }
}
