import { parseLocal, rentalTotal, tripDays, type Car, type Place } from './core'
import { q } from './db'
import { routeBetween } from './geo'
import { HttpError } from './http'

export const CAR_COLS = `id, name, body, color, seats, fuel, transmission, rate_per_day, active, version, (photo is not null) as has_photo`

function place(v: any, what: string): Place {
  const lat = Number(v?.lat), lon = Number(v?.lon)
  const label = String(v?.label ?? '').trim().slice(0, 200)
  if (!label || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) throw new HttpError(`Choose the ${what} from the suggestions`)
  return { label, lat, lon }
}

/** Validates a trip. Distance is informational only: price depends on days. */
export async function readTrip(raw: any) {
  const from = place(raw?.from, 'pickup location')
  const to = place(raw?.to, 'destination')
  const start = parseLocal(raw?.start), end = parseLocal(raw?.end)
  if (!start || !end) throw new HttpError('Choose pickup and return times')
  if (start.getTime() < Date.now() - 15 * 60_000) throw new HttpError('Pickup time is in the past')
  if (end <= start) throw new HttpError('Return must be after pickup')
  if (end.getTime() - start.getTime() > 60 * 86_400_000) throw new HttpError('For trips over 60 days, please call us')
  const r = await routeBetween(from, to)
  const km = Math.max(1, Math.round(r.km))
  if (km > 8000) throw new HttpError('That trip is too long. Please call us.')
  return { from, to, start, end, km, days: tripDays(start, end), route: r }
}

export type Trip = Awaited<ReturnType<typeof readTrip>>

/** Cars not already taken by a confirmed booking in this window. */
export async function availableCars(start: Date, end: Date) {
  return q<Car>(
    `select ${CAR_COLS} from cars c where active and not deleted and not exists (
       select 1 from bookings b where b.car_id = c.id and b.status = 'confirmed' and b.start_at < $2 and b.end_at > $1)
     order by rate_per_day`,
    [start.toISOString(), end.toISOString()])
}

export const priceFor = (car: Car, t: Trip) => rentalTotal(car.rate_per_day, t.days)
