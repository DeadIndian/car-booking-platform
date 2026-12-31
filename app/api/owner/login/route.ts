import { cookies } from 'next/headers'
import { COOKIE, MAX_AGE, makeSession, ownerPassword, safeEqual } from '@/lib/auth'
import { body, fail, limit, route } from '@/lib/http'

export const POST = route(async (req) => {
  limit(req, 'login', 8, 15 * 60_000)
  const real = ownerPassword()
  if (!real) return fail('OWNER_PASSWORD is not set on the server', 500)
  if (!safeEqual(String((await body(req)).password ?? ''), real)) return fail('Wrong password', 401)
  ;(await cookies()).set(COOKIE, await makeSession(), {
    httpOnly: true, sameSite: 'lax', secure: new URL(req.url).protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https',
    path: '/', maxAge: MAX_AGE,
  })
  return Response.json({ ok: true })
})

export const DELETE = route(async () => {
  ;(await cookies()).delete(COOKIE)
  return Response.json({ ok: true })
})
