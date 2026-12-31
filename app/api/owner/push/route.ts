import { q } from '@/lib/db'
import { body, fail, ownerRoute } from '@/lib/http'
import { notifyOwner, publicKey } from '@/lib/push'

export const GET = ownerRoute(async () => Response.json({ publicKey: await publicKey() }))

export const POST = ownerRoute(async (req) => {
  const d = await body(req)
  if (d.test) return Response.json({ sent: await notifyOwner('Raj Drives test', 'Notifications are working.', '/owner') })
  const sub = d.subscription
  if (typeof sub?.endpoint !== 'string' || !sub.endpoint.startsWith('https://') || !sub.keys?.p256dh || !sub.keys?.auth) return fail('Bad subscription')
  await q(`insert into push_subs(endpoint, sub) values ($1,$2) on conflict (endpoint) do update set sub = excluded.sub`, [sub.endpoint, JSON.stringify(sub)])
  return Response.json({ ok: true })
})

export const DELETE = ownerRoute(async (req) => {
  await q(`delete from push_subs where endpoint = $1`, [String((await body(req)).endpoint)])
  return Response.json({ ok: true })
})
