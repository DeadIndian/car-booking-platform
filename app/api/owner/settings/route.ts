import { normalizePhone } from '@/lib/core'
import { q } from '@/lib/db'
import { body, fail, ownerRoute } from '@/lib/http'
import { getBusiness, setSetting } from '@/lib/settings'

export const GET = ownerRoute(async () => {
  const [{ n }] = await q(`select count(*)::int as n from bookings where is_demo`)
  return Response.json({ business: await getBusiness(), demo: n })
})

export const PUT = ownerRoute(async (req) => {
  const d = await body(req)
  const phone = normalizePhone(d.phone), whatsapp = normalizePhone(d.whatsapp)
  if (!phone || !whatsapp) return fail('Enter valid phone and WhatsApp numbers')
  const officeLat = Number(d.officeLat), officeLon = Number(d.officeLon)
  if (!String(d.officeLabel ?? '').trim() || !(Math.abs(officeLat) <= 90) || !(Math.abs(officeLon) <= 180)) return fail('Choose the office from the suggestions')
  const popular = (Array.isArray(d.popular) ? d.popular : [])
    .slice(0, 8)
    .map((p: any) => ({ label: String(p?.label ?? '').trim().slice(0, 200), lat: Number(p?.lat), lon: Number(p?.lon) }))
    .filter((p: any) => p.label && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180)
  await setSetting('business', JSON.stringify({ phone, whatsapp, officeLabel: String(d.officeLabel).slice(0, 200), officeLat, officeLon, popular }))
  return Response.json({ ok: true })
})

export const DELETE = ownerRoute(async () => {
  await q(`delete from bookings where is_demo`)
  return Response.json({ ok: true })
})
