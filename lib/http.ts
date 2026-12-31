import { isOwner } from './auth'

export const fail = (error: string, status = 400) => Response.json({ error }, { status })

export class HttpError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

type Handler = (req: Request, ctx: any) => Promise<Response>

export const route = (fn: Handler): Handler => async (req, ctx) => {
  try {
    return await fn(req, ctx)
  } catch (e) {
    if (e instanceof HttpError) return fail(e.message, e.status)
    console.error(e)
    return fail('Something went wrong. Please try again.', 500)
  }
}

export const ownerRoute = (fn: Handler): Handler =>
  route(async (req, ctx) => {
    if (!(await isOwner())) return fail('Please log in', 401)
    return fn(req, ctx)
  })

// In-memory limiter: enough for one small server. x-forwarded-for is only trustworthy behind a proxy.
const hits = new Map<string, number[]>()
export function limit(req: Request, bucket: string, max: number, windowMs: number) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local'
  const key = `${bucket}:${ip}`
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= max) throw new HttpError('Too many attempts. Please wait a bit or call us.', 429)
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 5000) hits.clear()
}

export async function body(req: Request): Promise<any> {
  try {
    return await req.json()
  } catch {
    throw new HttpError('Invalid request')
  }
}
