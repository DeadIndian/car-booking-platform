import { q } from '@/lib/db'
import { fail, route } from '@/lib/http'

export const GET = route(async (_req, { params }) => {
  const id = Number((await params).id)
  const [car] = Number.isInteger(id) ? await q(`select photo, photo_type from cars where id = $1`, [id]) : []
  if (!car?.photo) return fail('Not found', 404)
  return new Response(new Uint8Array(car.photo), { headers: { 'Content-Type': car.photo_type, 'Cache-Control': 'public, max-age=31536000, immutable' } })
})
