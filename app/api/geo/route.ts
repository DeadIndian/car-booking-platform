import { reversePlace, searchPlaces } from '@/lib/geo'
import { fail, limit, route } from '@/lib/http'
import { getBusiness } from '@/lib/settings'

export const GET = route(async (req) => {
  limit(req, 'geo', 120, 60_000)
  const p = new URL(req.url).searchParams
  try {
    if (p.has('lat')) {
      const lat = Number(p.get('lat')), lon = Number(p.get('lon'))
      if (!(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) return fail('Bad location')
      return Response.json({ places: [await reversePlace(lat, lon)] })
    }
    const text = (p.get('q') ?? '').trim().slice(0, 100)
    if (text.length < 2) return Response.json({ places: [] })
    const b = await getBusiness()
    return Response.json({ places: await searchPlaces(text, { lat: b.officeLat, lon: b.officeLon }) })
  } catch (e) {
    console.warn(e)
    return fail('Search is unavailable right now. Please try again.', 502)
  }
})
