import { q } from '@/lib/db'
import { ownerRoute } from '@/lib/http'

export const GET = ownerRoute(async () => {
  // Licence retention: erase photos 30 days after a request is closed.
  await q(`update bookings set licence = null, licence_type = null where licence is not null and closed_at < now() - interval '30 days'`)
  const bookings = await q(
    `select b.id, b.name, b.phone, b.whatsapp, b.pickup, b.dropoff, b.start_at, b.end_at, b.total, b.final_amount, b.status, b.created_at, b.is_demo, c.name as car
     from bookings b join cars c on c.id = b.car_id order by b.created_at desc limit 500`)
  return Response.json({ bookings })
})
