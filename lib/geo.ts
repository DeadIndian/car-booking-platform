// Free OpenStreetMap services (Photon for search, OSRM for routes). Fine for a small fleet;
// swap for a paid or self-hosted service if traffic grows.
import { haversineKm, type Place } from './core'

const UA = { 'User-Agent': 'raj-drives-web/1.0' }
const cache = new Map<string, { at: number; value: any }>()

async function cached<T>(url: string): Promise<T> {
  const hit = cache.get(url)
  if (hit && Date.now() - hit.at < 3_600_000) return hit.value
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(7000), cache: 'no-store' })
  if (!res.ok) throw new Error(`map service ${res.status}`)
  const value = await res.json()
  if (cache.size > 500) cache.clear()
  cache.set(url, { at: Date.now(), value })
  return value
}

const label = (p: any) =>
  [p.name, p.housenumber && `${p.housenumber} ${p.street ?? ''}`, !p.housenumber && p.street, p.district, p.city ?? p.county, p.state]
    .filter((x, i, a) => x && a.indexOf(x) === i)
    .join(', ')

const toPlaces = (data: any): Place[] =>
  (data.features ?? [])
    .map((f: any) => ({ label: label(f.properties), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] }))
    .filter((p: Place, i: number, a: Place[]) => p.label && a.findIndex((x) => x.label === p.label) === i)

export async function searchPlaces(text: string, near: { lat: number; lon: number }) {
  const params = new URLSearchParams({ q: text, limit: '8', lang: 'en', lat: String(near.lat), lon: String(near.lon), bbox: '68,6,98,36' })
  return toPlaces(await cached(`https://photon.komoot.io/api/?${params}`))
}

export async function reversePlace(lat: number, lon: number): Promise<Place> {
  const found = toPlaces(await cached(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}&lang=en`))[0]
  return { label: found?.label ?? 'My location', lat, lon }
}

export async function routeBetween(a: Place, b: Place) {
  try {
    const data = await cached<any>(
      `https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=simplified&geometries=geojson`)
    const r = data.routes[0]
    return { km: r.distance / 1000, minutes: r.duration / 60, rough: false, line: r.geometry.coordinates.map(([x, y]: number[]) => [y, x]) as [number, number][] }
  } catch (e) {
    console.warn('routing unavailable, using straight-line estimate', e)
    const km = haversineKm(a, b) * 1.3
    return { km, minutes: (km / 45) * 60, rough: true, line: [[a.lat, a.lon], [b.lat, b.lon]] as [number, number][] }
  }
}
