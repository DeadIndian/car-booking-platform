import { BODIES, sniffType } from './core'
import { HttpError } from './http'

export async function readCar(req: Request) {
  const form = await req.formData().catch(() => null)
  if (!form) throw new HttpError('Invalid request')
  const text = (k: string) => String(form.get(k) ?? '').trim().slice(0, 60)
  const num = (k: string, min: number, max: number, what: string) => {
    const n = Number(form.get(k))
    if (form.get(k) === '' || !(n >= min && n <= max)) throw new HttpError(`Enter a valid ${what}`)
    return n
  }
  const name = text('name')
  if (!name) throw new HttpError('Enter the car name')
  const bodyType = text('body')
  if (!(BODIES as readonly string[]).includes(bodyType)) throw new HttpError('Choose a body type')
  const color = /^#[0-9a-f]{6}$/i.test(text('color')) ? text('color') : '#111111'
  const values = [name, bodyType, color, Math.round(num('seats', 1, 20, 'seat count')), text('fuel') || 'Petrol',
    text('transmission') || 'Manual', num('rate_per_day', 1, 1000000, 'price per day'),
    form.get('active') === 'true']

  let photo: { data: Buffer; type: string } | null = null
  const file = form.get('photo')
  if (file instanceof File && file.size) {
    if (file.size > 3_000_000) throw new HttpError('Photo is too large (max 3 MB)', 413)
    const data = Buffer.from(await file.arrayBuffer())
    const type = sniffType(data)
    if (!type?.startsWith('image/')) throw new HttpError('Photo must be a JPG, PNG or WebP')
    photo = { data, type }
  }
  return { values, photo }
}
