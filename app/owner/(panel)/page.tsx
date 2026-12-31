'use client'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api } from '@/components/api'
import { PushPanel } from '@/components/PushPanel'
import { fmtDate, inr, STATUSES, STATUS_LABEL, type Status } from '@/lib/core'

const ago = (d: string) => {
  const m = Math.floor((Date.now() - +new Date(d)) / 60000)
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`
}

export default function Requests() {
  const [list, setList] = useState<any[] | null>(null)
  const [tab, setTab] = useState<Status | 'all'>('new')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const saved = sessionStorage.getItem('raj-drives-tab')
    if (saved) setTab(saved as Status)
    const load = () => api('/api/owner/bookings').then((d) => {
      setList(d.bookings)
      setError('')
      const fresh = d.bookings.filter((b: any) => b.status === 'new').length
      document.title = fresh ? `(${fresh}) Requests | Raj Drives` : 'Requests | Raj Drives'
      const nav = navigator as any
      if (fresh) nav.setAppBadge?.(fresh)?.catch(() => {})
      else nav.clearAppBadge?.()?.catch(() => {})
    }).catch((e) => setError(e.message))
    load()
    // Live updates: poll, refresh on focus, and refresh the moment a push arrives.
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 20_000)
    addEventListener('focus', load)
    navigator.serviceWorker?.addEventListener('message', load)
    return () => { clearInterval(t); removeEventListener('focus', load); navigator.serviceWorker?.removeEventListener('message', load) }
  }, [])

  const term = search.trim().toLowerCase()
  const shown = (list ?? []).filter((b) =>
    term ? `${b.name} ${b.phone} ${b.car} ${b.dropoff}`.toLowerCase().includes(term) : tab === 'all' || b.status === tab)

  return (
    <>
      <PushPanel compact />
      <input type="search" placeholder="Search name, phone, car or place" aria-label="Search requests" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="chips">
        {(['all', ...STATUSES] as const).map((s) => (
          <button key={s} className={`pill ${tab === s && !term ? 'on' : ''}`} onClick={() => { setTab(s); setSearch(''); sessionStorage.setItem('raj-drives-tab', s) }}>
            {s === 'all' ? 'All' : STATUS_LABEL[s]} {list && (s === 'all' ? list.length : list.filter((b) => b.status === s).length)}
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {!list && !error && <><div className="skeleton" /><div className="skeleton" /></>}
      {list && !shown.length && <p className="note">Nothing here.</p>}
      {shown.map((b) => (
        <Link key={b.id} href={`/owner/requests/${b.id}`} className="card stack" style={{ gap: 4 }}>
          <span className="row between"><b>{b.name}</b><span className={`badge ${b.status}`}>{STATUS_LABEL[b.status as Status]}</span></span>
          <span>{b.car} · <b>{inr(b.final_amount ?? b.total)}</b></span>
          <span className="muted small">{fmtDate(b.start_at)} <ArrowRight size={12} aria-label="to" /> {b.dropoff.split(',')[0]}</span>
          <span className="muted small">{ago(b.created_at)}{b.is_demo ? ' · demo data' : ''}</span>
        </Link>
      ))}
    </>
  )
}
