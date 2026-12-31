'use client'
import { ChevronLeft, MessageCircle, Phone } from 'lucide-react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { api } from '@/components/api'
import { fmtDate, inr, STATUSES, STATUS_LABEL, waLink, type Status } from '@/lib/core'

const maps = (label: string, lat: number | null, lon: number | null) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lat == null ? label : `${lat},${lon}`)}`

export default function Detail() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [data, setData] = useState<any>(null)
  const [note, setNote] = useState('')
  const [amount, setAmount] = useState('')
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [zoom, setZoom] = useState(false)

  const load = useCallback(() => api(`/api/owner/bookings/${id}`).then((d) => {
    setData(d)
    setNote(d.booking.note)
    setAmount(d.booking.final_amount ?? '')
  }).catch((e) => setError(e.message)), [id])
  useEffect(() => { load() }, [load])

  const save = async (patch: object) => {
    setError('')
    setMsg('')
    try {
      await api(`/api/owner/bookings/${id}`, { method: 'PATCH', json: patch })
      await load()
      setMsg('Saved')
    } catch (e: any) {
      setError(e.message)
    }
  }

  if (!data) return error ? <p className="error">{error}</p> : <div className="skeleton" />
  const { booking: b, history, conflicts } = data
  const past = (s: string) => history.find((h: any) => h.status === s)?.n ?? 0
  const total = history.reduce((n: number, h: any) => n + h.n, 0)
  const hello = `Hi ${b.name}, this is Raj Drives. You requested the ${b.car} for ${fmtDate(b.start_at)} to ${fmtDate(b.end_at)}, ${b.pickup.split(',')[0]} to ${b.dropoff.split(',')[0]} (total ${inr(b.total)}).`
  const licence = `/api/owner/licence/${b.id}`

  return (
    <>
      <Link href="/owner" className="muted row"><ChevronLeft size={18} aria-hidden /> All requests</Link>
      <div className="row between"><h1>{b.name}</h1><span className={`badge ${b.status}`}>{STATUS_LABEL[b.status as Status]}</span></div>
      <p className="muted small">Requested {fmtDate(b.created_at)}{b.is_demo ? ' · demo data' : ''}</p>

      {total > 0 && (
        <p className="note">
          Returning number: {total} earlier request{total > 1 ? 's' : ''} ({past('completed') + past('confirmed')} booked, {past('cancelled')} cancelled, <b style={{ color: past('fake') ? 'var(--bad)' : undefined }}>{past('fake')} fake</b>).
        </p>
      )}
      {conflicts.length > 0 && b.status !== 'completed' && (
        <p className="error">{b.car} is already confirmed for {conflicts.map((c: any) => `${c.name} (${fmtDate(c.start_at)})`).join(', ')}.</p>
      )}

      <div className="grid2">
        <a className="btn" href={`tel:+${b.phone}`} onClick={() => b.status === 'new' && save({ status: 'contacted' })}><Phone size={18} aria-hidden /> Call</a>
        <a className="btn wa" href={waLink(b.whatsapp, hello)} target="_blank" rel="noreferrer" onClick={() => b.status === 'new' && save({ status: 'contacted' })}><MessageCircle size={18} aria-hidden /> WhatsApp</a>
      </div>

      <dl className="card kv">
        <dt>Phone</dt><dd>+{b.phone}</dd>
        <dt>WhatsApp</dt><dd>+{b.whatsapp}</dd>
        <dt>Car</dt><dd><b>{b.car}</b></dd>
        <dt>Pickup</dt><dd><a href={maps(b.pickup, b.pickup_lat, b.pickup_lon)} target="_blank" rel="noreferrer"><u>{b.pickup}</u></a></dd>
        <dt>Drop</dt><dd><a href={maps(b.dropoff, b.drop_lat, b.drop_lon)} target="_blank" rel="noreferrer"><u>{b.dropoff}</u></a></dd>
        <dt>From</dt><dd>{fmtDate(b.start_at)}</dd>
        <dt>To</dt><dd>{fmtDate(b.end_at)}</dd>
        <dt>Distance</dt><dd>{b.km} km route</dd>
        <dt>Total</dt><dd><b>{inr(b.total)}</b></dd>
        {b.message && <><dt>Message</dt><dd>{b.message}</dd></>}
      </dl>

      <h2>Driving licence</h2>
      {!b.licence_type && <p className="note">{b.is_demo ? 'Demo request, no photo.' : 'No photo stored (erased 30 days after closing).'}</p>}
      {b.licence_type === 'application/pdf' && <a className="btn ghost" href={licence} target="_blank">Open licence PDF</a>}
      {b.licence_type?.startsWith('image/') && <img className="licence" src={licence} alt={`${b.name}'s driving licence`} onClick={() => setZoom(true)} />}
      {zoom && <button type="button" className="lightbox" aria-label="Close enlarged licence" onClick={() => setZoom(false)}><img src={licence} alt="" /></button>}

      <h2>Status</h2>
      <div className="row wrap">
        {STATUSES.map((s) => (
          <button key={s} className={`pill ${b.status === s ? 'on' : ''}`} aria-pressed={b.status === s} onClick={() => save({ status: s })}>{STATUS_LABEL[s]}</button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted small">Only “Confirmed” blocks the car for these dates.</p>

      <label className="field">Final amount (₹)<input type="number" inputMode="numeric" min={0} placeholder={String(Math.round(b.total))} value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
      <label className="field">Private notes<textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Advance received, pickup from home…" /></label>
      <button className="btn" onClick={() => save({ note, finalAmount: amount })}>Save</button>
      {msg && <p className="small" role="status">{msg}</p>}
      <button className="btn danger" onClick={async () => {
        if (!confirm('Delete this request and its licence photo permanently?')) return
        await api(`/api/owner/bookings/${id}`, { method: 'DELETE' })
        router.push('/owner')
      }}>Delete request</button>
    </>
  )
}
