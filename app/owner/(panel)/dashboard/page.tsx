'use client'
import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '@/components/api'
import { inr, STATUSES, STATUS_LABEL, toLocal } from '@/lib/core'

export default function Dashboard() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState<any>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setPicked(null)
    api(`/api/owner/stats?days=${days}`).then(setData).catch((e) => setError(e.message))
  }, [days])

  if (!data) return error ? <p className="error">{error}</p> : <div className="skeleton" />

  const count = (s: string) => data.byStatus.find((x: any) => x.status === s)?.n ?? 0
  const amount = (s: string) => data.byStatus.find((x: any) => x.status === s)?.amount ?? 0
  const total = STATUSES.reduce((n, s) => n + count(s), 0)
  const deals = count('confirmed') + count('completed')
  const genuine = total - count('fake')
  const chartDays = Math.min(days, 30)
  const series = Array.from({ length: chartDays }, (_, i) => {
    const day = toLocal(new Date(Date.now() - (chartDays - 1 - i) * 86_400_000)).slice(0, 10)
    return { day, n: data.daily.find((d: any) => d.day === day)?.n ?? 0 }
  })
  const max = Math.max(1, ...series.map((d) => d.n))
  const nice = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const sel = series.find((d) => d.day === picked)

  const tiles: [string, string | number, string?][] = [
    ['Requests', total],
    ['Deals closed', deals, `${genuine ? Math.round((deals / genuine) * 100) : 0}% of genuine requests`],
    ['Revenue', inr(amount('confirmed') + amount('completed')), 'confirmed + completed'],
    ['Waiting on you', count('new') + count('contacted'), 'new + contacted'],
    ['Cancelled', count('cancelled')],
    ['Fake', count('fake'), total ? `${Math.round((count('fake') / total) * 100)}% of requests` : undefined],
  ]

  return (
    <>
      <div className="chips">
        {[7, 30, 90, 365].map((d) => <button key={d} className={`pill ${days === d ? 'on' : ''}`} onClick={() => setDays(d)}>{d === 365 ? '1 year' : `${d} days`}</button>)}
      </div>
      <div className="tiles">
        {tiles.map(([label, value, sub]) => (
          <div key={label} className="card tile"><span className="muted small">{label}</span><b>{value}</b>{sub && <span className="muted small">{sub}</span>}</div>
        ))}
      </div>

      <section className="card stack">
        <h3>Requests per day, last {chartDays} days</h3>
        <p className="small muted" role="status">{sel ? `${nice(sel.day)}: ${sel.n} request${sel.n === 1 ? '' : 's'}` : `Peak ${max} in a day. Tap a bar for details.`}</p>
        <div className="bars">
          {series.map((d) => (
            <button key={d.day} title={`${nice(d.day)}: ${d.n}`} aria-label={`${nice(d.day)}: ${d.n} requests`} onClick={() => setPicked(d.day)} onMouseEnter={() => setPicked(d.day)}>
              <i style={{ height: `${(d.n / max) * 100}%` }} />
            </button>
          ))}
        </div>
        <div className="row between small muted"><span>{nice(series[0].day)}</span><span>Today</span></div>
      </section>

      <section className="card">
        <h3>By status</h3>
        <table><tbody>
          {STATUSES.map((s) => <tr key={s}><td><span className={`badge ${s}`}>{STATUS_LABEL[s]}</span></td><td>{count(s)}</td></tr>)}
        </tbody></table>
      </section>

      <section className="card">
        <h3>By car</h3>
        <table>
          <thead><tr><th>Car</th><th>Requests</th><th>Deals</th><th>Revenue</th></tr></thead>
          <tbody>{data.cars.map((c: any) => <tr key={c.name}><td>{c.name}</td><td>{c.requests}</td><td>{c.deals}</td><td>{inr(c.amount)}</td></tr>)}</tbody>
        </table>
      </section>
      <a className="btn ghost" href="/api/owner/export"><Download size={18} aria-hidden /> Download all bookings (CSV)</a>
    </>
  )
}
