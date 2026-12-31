import { csvCell, fmtDate } from '@/lib/core'
import { q } from '@/lib/db'
import { ownerRoute } from '@/lib/http'

export const GET = ownerRoute(async () => {
  const rows = await q(
    `select b.id, b.created_at, b.status, b.name, b.phone, c.name as car, b.pickup, b.dropoff, b.start_at, b.end_at, b.km, b.total, b.final_amount, b.note
     from bookings b join cars c on c.id = b.car_id order by b.id`)
  const head = Object.keys(rows[0] ?? { id: 0 })
  const csv = [head, ...rows.map((r: any) => head.map((k) => (k.endsWith('_at') ? fmtDate(r[k]) : r[k])))]
    .map((r) => r.map(csvCell).join(','))
    .join('\r\n')
  return new Response('\ufeff' + csv, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="raj-drives-bookings.csv"', 'Cache-Control': 'no-store' },
  })
})
