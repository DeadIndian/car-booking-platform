import { TZ } from '@/lib/core'
import { q } from '@/lib/db'
import { ownerRoute } from '@/lib/http'

export const GET = ownerRoute(async (req) => {
  const days = Math.min(365, Math.max(1, Number(new URL(req.url).searchParams.get('days')) || 30))
  const since = `created_at > now() - make_interval(days => $1::int)`
  const money = `coalesce(final_amount, total)`
  const [byStatus, daily, cars] = await Promise.all([
    q(`select status, count(*)::int as n, coalesce(sum(${money}),0)::float as amount from bookings where ${since} group by status`, [days]),
    q(`select to_char(created_at at time zone '${TZ}', 'YYYY-MM-DD') as day, count(*)::int as n from bookings where ${since} group by 1`, [days]),
    q(`select c.name, count(b.id)::int as requests,
         count(b.id) filter (where b.status in ('confirmed','completed'))::int as deals,
         coalesce(sum(coalesce(b.final_amount, b.total)) filter (where b.status in ('confirmed','completed')),0)::float as amount
       from cars c left join bookings b on b.car_id = c.id and b.created_at > now() - make_interval(days => $1::int)
       where not c.deleted group by c.id, c.name order by deals desc, requests desc, c.name`, [days]),
  ])
  return Response.json({ byStatus, daily, cars })
})
