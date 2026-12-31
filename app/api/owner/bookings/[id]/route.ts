import { STATUSES } from '@/lib/core'
import { q } from '@/lib/db'
import { body, fail, ownerRoute, HttpError } from '@/lib/http'

const idOf = async (ctx: any) => {
  const id = Number((await ctx.params).id)
  if (!Number.isInteger(id) || id < 1 || id > 2_000_000_000) throw new HttpError('Not found', 404)
  return id
}

const clash = (carId: number, id: number) =>
  q(`select o.id, o.name, o.start_at, o.end_at from bookings o, bookings me
     where me.id = $2 and o.car_id = $1 and o.id <> me.id and o.status = 'confirmed' and o.start_at < me.end_at and o.end_at > me.start_at`, [carId, id])

export const GET = ownerRoute(async (_req, ctx) => {
  const id = await idOf(ctx)
  const [b] = await q(
    `select b.id, b.car_id, b.name, b.phone, b.whatsapp, b.message, b.pickup, b.dropoff, b.pickup_lat, b.pickup_lon, b.drop_lat, b.drop_lon,
       b.start_at, b.end_at, b.km, b.total, b.final_amount, b.status, b.note, b.licence_type, b.is_demo, b.created_at, c.name as car
     from bookings b join cars c on c.id = b.car_id where b.id = $1`, [id])
  if (!b) return fail('Not found', 404)
  const history = await q(`select status, count(*)::int as n from bookings where phone = $1 and id <> $2 group by status`, [b.phone, id])
  return Response.json({ booking: b, history, conflicts: await clash(b.car_id, id) })
})

export const PATCH = ownerRoute(async (req, ctx) => {
  const id = await idOf(ctx)
  const data = await body(req)
  const [b] = await q(`select car_id, status, note, final_amount from bookings where id = $1`, [id])
  if (!b) return fail('Not found', 404)
  const status = data.status ?? b.status
  if (!STATUSES.includes(status)) return fail('Unknown status')
  if (status === 'confirmed' && b.status !== 'confirmed' && (await clash(b.car_id, id)).length)
    return fail('This car is already confirmed for someone else in these dates', 409)
  const note = data.note === undefined ? b.note : String(data.note).slice(0, 2000)
  let amount = b.final_amount
  if (data.finalAmount !== undefined) {
    amount = data.finalAmount === null || data.finalAmount === '' ? null : Number(data.finalAmount)
    if (amount !== null && !(amount >= 0 && amount < 1e8)) return fail('Enter a valid amount')
  }
  const closed = ['completed', 'cancelled', 'fake'].includes(status)
  await q(
    `update bookings set status = $2, note = $3, final_amount = $4, closed_at = case when $5 then coalesce(closed_at, now()) else null end where id = $1`,
    [id, status, note, amount, closed])
  return Response.json({ ok: true })
})

export const DELETE = ownerRoute(async (_req, ctx) => {
  await q(`delete from bookings where id = $1`, [await idOf(ctx)])
  return Response.json({ ok: true })
})
