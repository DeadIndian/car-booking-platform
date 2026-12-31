import { body, limit, route } from '@/lib/http'
import { availableCars, priceFor, readTrip } from '@/lib/trip'

export const POST = route(async (req) => {
  limit(req, 'quote', 60, 60_000)
  const t = await readTrip(await body(req))
  const cars = (await availableCars(t.start, t.end)).map((c) => ({ ...c, price: priceFor(c, t) }))
  return Response.json({ cars, km: t.km, days: t.days, rough: t.route.rough, minutes: Math.round(t.route.minutes), line: t.route.line })
})
