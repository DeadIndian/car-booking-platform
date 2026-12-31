import { readCar } from '@/lib/carform'
import { q } from '@/lib/db'
import { fail, ownerRoute } from '@/lib/http'

export const PUT = ownerRoute(async (req, { params }) => {
  const id = Number((await params).id)
  if (!Number.isInteger(id)) return fail('Not found', 404)
  const { values, photo } = await readCar(req)
  await q(
    `update cars set name=$2, body=$3, color=$4, seats=$5, fuel=$6, transmission=$7, rate_per_day=$8, active=$9, version=version+1 where id=$1`,
    [id, ...values])
  if (photo) await q(`update cars set photo=$2, photo_type=$3 where id=$1`, [id, photo.data, photo.type])
  return Response.json({ ok: true })
})

// Soft delete keeps past bookings intact.
export const DELETE = ownerRoute(async (_req, { params }) => {
  const id = Number((await params).id)
  if (!Number.isInteger(id)) return fail('Not found', 404)
  await q(`update cars set deleted = true, active = false where id = $1`, [id])
  return Response.json({ ok: true })
})
