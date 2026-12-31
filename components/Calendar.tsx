'use client'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { addDays } from '@/lib/core'

export function Calendar({ today, value, days, onPick }: { today: string; value: string; days: number; onPick: (day: string) => void }) {
  const [month, setMonth] = useState(value.slice(0, 7))
  const first = new Date(`${month}-01T00:00:00Z`)
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  const shift = (n: number) => setMonth(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + n, 1)).toISOString().slice(0, 7))
  const end = addDays(value, days)

  return (
    <div>
      <div className="row between" style={{ marginBottom: 8 }}>
        <button type="button" className="round" aria-label="Previous month" disabled={month <= today.slice(0, 7)} onClick={() => shift(-1)}><ChevronLeft size={20} aria-hidden /></button>
        <b aria-live="polite">{first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</b>
        <button type="button" className="round" aria-label="Next month" onClick={() => shift(1)}><ChevronRight size={20} aria-hidden /></button>
      </div>
      <div className="cal">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i}>{d}</span>)}
        {Array.from({ length: first.getUTCDay() }, (_, i) => <span key={`gap${i}`} />)}
        {Array.from({ length }, (_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, '0')}`
          const cls = day === value || day === end ? 'on' : day > value && day < end ? 'in' : ''
          return <button type="button" key={day} className={cls} aria-pressed={day === value} aria-label={new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} disabled={day < today} onClick={() => onPick(day)}>{i + 1}</button>
        })}
      </div>
    </div>
  )
}
