'use client'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '@/components/api'
import { PlaceInput } from '@/components/PlaceInput'
import { PushPanel } from '@/components/PushPanel'
import type { Place } from '@/lib/core'

export default function Settings() {
  const [form, setForm] = useState<{ phone: string; whatsapp: string } | null>(null)
  const [office, setOffice] = useState<Place | null>(null)
  const [popular, setPopular] = useState<Place[]>([])
  const [adding, setAdding] = useState(0)
  const [demo, setDemo] = useState(0)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const load = () => api('/api/owner/settings').then(({ business: b, demo }) => {
    setForm({ phone: `+${b.phone}`, whatsapp: `+${b.whatsapp}` })
    setOffice({ label: b.officeLabel, lat: b.officeLat, lon: b.officeLon })
    setPopular(b.popular)
    setDemo(demo)
  }).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  return (
    <>
      <PushPanel />
      {form && (
        <form className="card stack" onSubmit={async (e) => {
          e.preventDefault()
          setError('')
          setMsg('')
          try {
            await api('/api/owner/settings', { method: 'PUT', json: { ...form, officeLabel: office?.label, officeLat: office?.lat, officeLon: office?.lon, popular } })
            setMsg('Saved')
          } catch (err: any) {
            setError(err.message)
          }
        }}>
          <h2>Business</h2>
          <label className="field">Phone customers call<input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label className="field">WhatsApp number<input type="tel" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} /></label>
          <span className="small" style={{ fontWeight: 600 }}>Office location</span>
          <PlaceInput value={office} onChange={setOffice} placeholder="Search office address" locate />
          <span className="small" style={{ fontWeight: 600 }}>Popular trips shown to customers (up to 8)</span>
          <div className="row wrap">
            {popular.map((p) => (
              <button type="button" key={p.label} className="pill" aria-label={`Remove ${p.label}`} onClick={() => setPopular(popular.filter((x) => x !== p))}>{p.label.split(',')[0]} <X size={14} aria-hidden /></button>
            ))}
          </div>
          {popular.length < 8 && <PlaceInput key={adding} value={null} placeholder="Add a city or place" onChange={(p) => { if (p) { setPopular([...popular.filter((x) => x.label !== p.label), p]); setAdding(adding + 1) } }} />}
          <span className="small muted">Press Save to apply.</span>
          {error && <p className="error">{error}</p>}
          <button className="btn">Save</button>
          {msg && <p className="small" role="status">{msg}</p>}
        </form>
      )}
      {demo > 0 && (
        <div className="card stack">
          <b>{demo} demo bookings are inflating your dashboard</b>
          <button className="btn danger" onClick={() => confirm('Delete all demo bookings?') && api('/api/owner/settings', { method: 'DELETE' }).then(load)}>Delete demo bookings</button>
        </div>
      )}
      <button className="btn ghost" onClick={() => api('/api/owner/login', { method: 'DELETE' }).then(() => (location.href = '/owner/login'))}>Log out</button>
    </>
  )
}
