import { routeBetween } from '@/lib/geo'
import { body, fail, limit, route } from '@/lib/http'

const ok = (p: any) => Math.abs(Number(p?.lat)) <= 90 && Math.abs(Number(p?.lon)) <= 180

export const POST = route(async (req) => {
  limit(req, 'route', 60, 60_000)
  const { from, to } = await body(req)
  if (!ok(from) || !ok(to)) return fail('Choose both places')
  const point = (p: any) => ({ label: '', lat: Number(p.lat), lon: Number(p.lon) })
  const r = await routeBetween(point(from), point(to))
  return Response.json({ km: Math.round(r.km), minutes: Math.round(r.minutes), line: r.line, rough: r.rough })
})
