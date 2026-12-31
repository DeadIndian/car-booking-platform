import { q } from '@/lib/db'
import { fail, ownerRoute } from '@/lib/http'

export const GET = ownerRoute(async (_req, { params }) => {
  const id = Number((await params).id)
  const [b] = Number.isInteger(id) ? await q(`select licence, licence_type from bookings where id = $1`, [id]) : []
  if (!b?.licence) return fail('No licence stored', 404)
  return new Response(new Uint8Array(b.licence), {
    headers: { 'Content-Type': b.licence_type, 'Cache-Control': 'private, no-store', 'Content-Disposition': 'inline' },
  })
})
