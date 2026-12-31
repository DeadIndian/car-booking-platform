'use client'
import { useEffect, useState } from 'react'
import { api } from '@/components/api'
import { CarPic } from '@/components/CarPic'
import { BODIES, inr, type Car } from '@/lib/core'

const BLANK = { id: 0, name: '', body: 'hatchback', color: '#d93a2f', seats: 5, fuel: 'Petrol', transmission: 'Manual', rate_per_day: 2000, active: true, has_photo: false, version: 1 } as Car

export default function Cars() {
  const [cars, setCars] = useState<Car[] | null>(null)
  const [edit, setEdit] = useState<Car | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = () => api('/api/owner/cars').then((d) => setCars(d.cars)).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  const formData = (c: Car, photo?: File | null) => {
    const f = new FormData()
    for (const k of ['name', 'body', 'color', 'seats', 'fuel', 'transmission', 'rate_per_day', 'active'] as const) f.set(k, String(c[k]))
    if (photo?.size) f.set('photo', photo)
    return f
  }

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const form = new FormData(ev.currentTarget)
    const next = { ...edit!, ...Object.fromEntries(form), active: form.get('active') === 'on' } as unknown as Car
    setBusy(true)
    setError('')
    try {
      await api(edit!.id ? `/api/owner/cars/${edit!.id}` : '/api/owner/cars', { method: edit!.id ? 'PUT' : 'POST', body: formData(next, form.get('photo') as File) })
      setEdit(null)
      await load()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  if (edit) {
    const field = (name: keyof Car, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
      <label className="field">{label}<input name={name} required defaultValue={String(edit[name])} {...props} /></label>
    )
    const select = (name: keyof Car, label: string, options: readonly string[]) => (
      <label className="field">{label}<select name={name} defaultValue={String(edit[name])}>{options.map((o) => <option key={o}>{o}</option>)}</select></label>
    )
    return (
      <form className="stack" onSubmit={submit}>
        <h1>{edit.id ? 'Edit car' : 'Add car'}</h1>
        {field('name', 'Name', { placeholder: 'Maruti Swift', maxLength: 60 })}
        <div className="grid2">
          {field('rate_per_day', 'Price per day (₹)', { type: 'number', min: 1, step: 'any' })}
          {select('body', 'Body type', BODIES)}
          {field('seats', 'Seats', { type: 'number', min: 1, max: 20 })}
          {select('fuel', 'Fuel', ['Petrol', 'Diesel', 'CNG', 'Electric'])}
          {select('transmission', 'Gearbox', ['Manual', 'Automatic'])}
          {field('color', 'Colour', { type: 'color' })}
          <label className="field">Photo (optional)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
        </div>
        <label className="check"><input type="checkbox" name="active" defaultChecked={edit.active} />Available for booking</label>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save car'}</button>
        <button type="button" className="btn ghost" onClick={() => { setEdit(null); setError('') }}>Cancel</button>
        {edit.id > 0 && (
          <button type="button" className="btn danger" onClick={async () => {
            if (!confirm(`Remove ${edit.name}? Past bookings are kept.`)) return
            await api(`/api/owner/cars/${edit.id}`, { method: 'DELETE' })
            setEdit(null)
            load()
          }}>Remove car</button>
        )}
      </form>
    )
  }

  return (
    <>
      <button className="btn" onClick={() => { setEdit(BLANK); scrollTo(0, 0) }}>+ Add car</button>
      {error && <p className="error">{error}</p>}
      {!cars && !error && <div className="skeleton" />}
      {cars?.map((c) => (
        <div key={c.id} className="card stack">
          <div className="car" style={{ border: 0, padding: 0, cursor: 'default' }}>
            <CarPic car={c} />
            <span><b>{c.name}</b><span className="muted small" style={{ display: 'block' }}>{c.seats} seats · {c.fuel} · {c.transmission}</span></span>
            <b>{inr(c.rate_per_day)}/day</b>
          </div>
          <div className="row between">
            <label className="check"><input type="checkbox" checked={c.active} onChange={() =>
              api(`/api/owner/cars/${c.id}`, { method: 'PUT', body: formData({ ...c, active: !c.active }) }).then(load).catch((e) => setError(e.message))
            } />{c.active ? 'Available' : 'Hidden (maintenance)'}</label>
            <button className="pill" onClick={() => { setEdit(c); scrollTo(0, 0) }}>Edit</button>
          </div>
        </div>
      ))}
    </>
  )
}
