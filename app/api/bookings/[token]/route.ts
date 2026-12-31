import { after } from 'next/server'
import { q } from '@/lib/db'
import { fail, limit, route } from '@/lib/http'
import { notifyOwner } from '@/lib/push'
import { getBusiness } from '@/lib/settings'

// The unguessable token is the customer's only credential. Never return licence or owner notes.
const find = async (token: string) =>
  (await q(
    `select b.id, b.name, b.status, b.pickup, b.dropoff, b.start_at, b.end_at, b.total, c.name as car
     from bookings b join cars c on c.id = b.car_id where b.token = $1`, [token]))[0]

export const GET = route(async (_req, { params }) => {
  const b = await find((await params).token)
  if (!b) return fail('Request not found', 404)
  const { id, ...safe } = b
  return Response.json({ booking: safe, business: await getBusiness() })
})

export const DELETE = route(async (req, { params }) => {
  limit(req, 'cancel', 10, 3_600_000)
  const b = await find((await params).token)
  if (!b) return fail('Request not found', 404)
  if (!['new', 'contacted'].includes(b.status)) return fail('Please call us to change this booking', 409)
  await q(`update bookings set status = 'cancelled', closed_at = now(), note = trim(note || E'\nCancelled by customer on the website') where id = $1`, [b.id])
  after(() => notifyOwner('Request cancelled', `${b.name} cancelled ${b.car}`, `/owner/requests/${b.id}`))
  return Response.json({ ok: true })
})
