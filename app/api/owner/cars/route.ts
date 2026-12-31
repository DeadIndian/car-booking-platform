import { readCar } from '@/lib/carform'
import { q } from '@/lib/db'
import { ownerRoute } from '@/lib/http'
import { CAR_COLS } from '@/lib/trip'

export const GET = ownerRoute(async () => Response.json({ cars: await q(`select ${CAR_COLS} from cars where not deleted order by id`) }))

export const POST = ownerRoute(async (req) => {
  const { values, photo } = await readCar(req)
  await q(
    `insert into cars(name, body, color, seats, fuel, transmission, rate_per_day, active, photo, photo_type)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [...values, photo?.data ?? null, photo?.type ?? null])
  return Response.json({ ok: true })
})
