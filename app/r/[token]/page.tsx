'use client'
import { CircleCheck, MessageCircle, Phone, Share2 } from 'lucide-react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useState } from 'react'
import { api } from '@/components/api'
import { Logo } from '@/components/Logo'
import { fmtDate, inr, waLink } from '@/lib/core'

const SAY: Record<string, [string, string]> = {
  new: ['Request sent', 'We have it. Expect a call or WhatsApp from us soon.'],
  contacted: ['We are talking', 'Finish the details with us on call or WhatsApp.'],
  confirmed: ['Booking confirmed', 'Your car is reserved. See you at pickup.'],
  completed: ['Trip completed', 'Thanks for driving with Raj Drives.'],
  cancelled: ['Request cancelled', 'Changed your mind? Start a new search any time.'],
  fake: ['Request closed', 'Please call us if you think this is a mistake.'],
}

function Status() {
  const { token } = useParams<{ token: string }>()
  const sent = useSearchParams().get('sent')
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState('')
  const load = useCallback(() => api(`/api/bookings/${token}`).then(setData).catch((e) => setError(e.message)), [token])

  useEffect(() => {
    load()
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 30_000)
    return () => clearInterval(t)
  }, [load])

  if (!data) return <div className="page stack">{error ? <p className="error">{error}</p> : <div className="skeleton" />}</div>
  const { booking: b, business } = data
  const [title, text] = SAY[b.status]
  const message = `Hi Raj Drives, I'm ${b.name}. I requested the ${b.car} for ${fmtDate(b.start_at)} (${b.pickup} to ${b.dropoff}).`

  return (
    <div className="page stack">
      {sent && b.status === 'new' && <CircleCheck size={64} style={{ alignSelf: 'center', color: 'var(--good)' }} aria-hidden />}
      <h1>{title}</h1>
      <p className="muted">{text}</p>
      <dl className="card kv">
        <dt>Car</dt><dd><b>{b.car}</b></dd>
        <dt>From</dt><dd>{b.pickup}</dd>
        <dt>To</dt><dd>{b.dropoff}</dd>
        <dt>Pickup</dt><dd>{fmtDate(b.start_at)}</dd>
        <dt>Return</dt><dd>{fmtDate(b.end_at)}</dd>
        <dt>Total</dt><dd><b>{inr(b.total)}</b></dd>
      </dl>
      <a className="btn wa block" href={waLink(business.whatsapp, message)} target="_blank" rel="noreferrer"><MessageCircle size={18} aria-hidden /> Message us on WhatsApp</a>
      <a className="btn ghost block" href={`tel:+${business.phone}`}><Phone size={18} aria-hidden /> Call us</a>
      <button className="btn ghost block" onClick={() => {
        const url = location.href.split('?')[0]
        if (navigator.share) navigator.share({ title: 'My Raj Drives request', url }).catch(() => {})
        else navigator.clipboard.writeText(url).then(() => alert('Link copied'))
      }}><Share2 size={18} aria-hidden /> Save or share this link</button>
      {(b.status === 'new' || b.status === 'contacted') && (
        <button className="btn danger block" onClick={() => {
          if (confirm('Cancel this request?')) api(`/api/bookings/${token}`, { method: 'DELETE' }).then(load).catch((e) => alert(e.message))
        }}>Cancel request</button>
      )}
      <Link href="/" className="muted small" style={{ textAlign: 'center' }}>Book another car</Link>
    </div>
  )
}

export default function Page() {
  return (
    <>
      <header className="top"><Link href="/"><Logo /></Link></header>
      <Suspense><Status /></Suspense>
    </>
  )
}
