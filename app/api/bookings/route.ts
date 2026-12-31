import { randomBytes } from 'node:crypto'
import { after } from 'next/server'
import { fmtDate, inr, normalizePhone, sniffType } from '@/lib/core'
import { q } from '@/lib/db'
import { HttpError, limit, route } from '@/lib/http'
import { notifyOwner } from '@/lib/push'
import { availableCars, priceFor, readTrip } from '@/lib/trip'

export const POST = route(async (req) => {
  if (Number(req.headers.get('content-length')) > 6_000_000) throw new HttpError('Licence file is too large (max 5 MB)', 413)
  const form = await req.formData().catch(() => null)
  if (!form) throw new HttpError('Invalid request')
  if (form.get('website')) throw new HttpError('Invalid request') // honeypot: real users never see this field

  let data: any
  try { data = JSON.parse(String(form.get('data'))) } catch { throw new HttpError('Invalid request') }
  if (!data || typeof data !== 'object') throw new HttpError('Invalid request')

  const name = String(data.name ?? '').trim().slice(0, 80)
  if (name.length < 2) throw new HttpError('Enter your name')
  const phone = normalizePhone(data.phone)
  if (!phone) throw new HttpError('Enter a valid 10-digit phone number')
  const whatsapp = normalizePhone(data.whatsapp || data.phone)
  if (!whatsapp) throw new HttpError('Enter a valid WhatsApp number')
  if (data.consent !== true) throw new HttpError('Please agree to share your licence')

  const file = form.get('licence')
  if (!(file instanceof File) || !file.size) throw new HttpError('Upload a photo of your driving licence')
  if (file.size > 5_000_000) throw new HttpError('Licence file is too large (max 5 MB)', 413)
  const licence = Buffer.from(await file.arrayBuffer())
  const type = sniffType(licence)
  if (!type) throw new HttpError('Licence must be a JPG, PNG, WebP or PDF')

  const t = await readTrip(data.trip)
  const car = (await availableCars(t.start, t.end)).find((c) => c.id === data.carId)
  if (!car) throw new HttpError('Sorry, that car was just taken. Please pick another.', 409)

  limit(req, 'booking', 6, 3_600_000)
  const [{ n }] = await q(`select count(*)::int as n from bookings where phone = $1 and created_at > now() - interval '1 day'`, [phone])
  if (n >= 4) throw new HttpError('You already have several requests today. Please call us instead.', 429)

  const price = priceFor(car, t)
  const token = randomBytes(16).toString('hex')
  const [row] = await q(
    `insert into bookings(token, car_id, name, phone, whatsapp, message, pickup, dropoff, pickup_lat, pickup_lon, drop_lat, drop_lon,
       start_at, end_at, km, total, licence, licence_type)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) returning id`,
    [token, car.id, name, phone, whatsapp, String(data.message ?? '').trim().slice(0, 500), t.from.label, t.to.label,
      t.from.lat, t.from.lon, t.to.lat, t.to.lon, t.start.toISOString(), t.end.toISOString(), t.km, price, licence, type])

  after(() => notifyOwner(`New request: ${car.name}`, `${name} · ${fmtDate(t.start)} · ${inr(price)}`, `/owner/requests/${row.id}`))
  return Response.json({ token })
})
