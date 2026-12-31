// Pure helpers shared by server and browser. No imports, so tests can load it directly.
export type Place = { label: string; lat: number; lon: number }
export type Status = 'new' | 'contacted' | 'confirmed' | 'completed' | 'cancelled' | 'fake'
export const STATUSES: Status[] = ['new', 'contacted', 'confirmed', 'completed', 'cancelled', 'fake']
export const STATUS_LABEL: Record<Status, string> = {
  new: 'New', contacted: 'Contacted', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled', fake: 'Fake',
}
export const BODIES = ['hatchback', 'sedan', 'suv', 'muv'] as const
export type Body = (typeof BODIES)[number]

export type Car = {
  id: number; name: string; body: Body; color: string; seats: number; fuel: string; transmission: string
  rate_per_day: number; active: boolean; has_photo: boolean; version: number
}

export const TZ = 'Asia/Kolkata'

/** "2027-01-02T10:00" (India time) -> Date. Returns null if malformed. */
export function parseLocal(v: unknown): Date | null {
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v)) return null
  const d = new Date(`${v}:00+05:30`)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Date -> "YYYY-MM-DDTHH:mm" in India time, for datetime-local inputs. */
export function toLocal(d: Date): string {
  return new Date(d.getTime() + 330 * 60_000).toISOString().slice(0, 16)
}

export const fmtDate = (d: string | Date) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(d))

export const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`

export const tripDays = (start: Date, end: Date) => Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86_400_000))

/** Fixed price: daily rate x days. Any part of a 24-hour day counts as a day. */
export const rentalTotal = (ratePerDay: number, days: number) => Math.round(ratePerDay * days)

/** Days to suggest for a there-and-back trip, at about 8 hours of driving a day. */
export const suggestDays = (minutesOneWay: number) => Math.max(1, Math.ceil((minutesOneWay * 2) / 60 / 8))

/** Calendar maths on "YYYY-MM-DD" strings, free of time zones. */
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

export function haversineKm(a: Place, b: Place) {
  const r = (x: number) => (x * Math.PI) / 180
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

/** Indian mobile numbers -> "91XXXXXXXXXX"; other international numbers need a leading +. */
export function normalizePhone(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const s = v.replace(/[\s\-().]/g, '')
  if (/^\+91[6-9]\d{9}$/.test(s)) return s.slice(1)
  if (/^(91|0)?[6-9]\d{9}$/.test(s)) return '91' + s.slice(-10)
  if (/^\+(?!91)\d{8,15}$/.test(s)) return s.slice(1)
  return null
}

export const waLink = (phone: string, text: string) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`

export function sniffType(b: Uint8Array): string | null {
  const at = (i: number, ...x: number[]) => x.every((v, j) => b[i + j] === v)
  if (at(0, 0xff, 0xd8, 0xff)) return 'image/jpeg'
  if (at(0, 0x89, 0x50, 0x4e, 0x47)) return 'image/png'
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return 'image/webp'
  if (at(0, 0x25, 0x50, 0x44, 0x46)) return 'application/pdf'
  return null
}

export function csvCell(v: unknown) {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}` // stop spreadsheet formula injection
  return `"${s.replaceAll('"', '""')}"`
}
