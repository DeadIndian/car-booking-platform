'use client'
import { History, LocateFixed, MapPin, X } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import type { Place } from '@/lib/core'
import { api, stored, store } from './api'

type Item = Place & { icon: React.ReactNode; hint?: string }

export function rememberPlace(p: Place) {
  const rest = stored<Place[]>('raj-drives-places', []).filter((x) => x.label !== p.label)
  store('raj-drives-places', [p, ...rest].slice(0, 4))
}

export function usePlaceSearch(query: string) {
  const [found, setFound] = useState<Place[]>([])
  const [state, setState] = useState<'idle' | 'busy' | string>('idle')
  useEffect(() => {
    setFound([])
    if (query.length < 2) return setState('idle')
    setState('busy')
    const ctl = new AbortController()
    const t = setTimeout(() => {
      api(`/api/geo?q=${encodeURIComponent(query)}`, { signal: ctl.signal })
        .then((d) => { setFound(d.places); setState(d.places.length ? 'idle' : 'No matches. Try a nearby landmark.') })
        .catch((e) => !ctl.signal.aborted && setState(e.message))
    }, 300)
    return () => { clearTimeout(t); ctl.abort() }
  }, [query])
  return { found, state, setState }
}

export function currentPlace(): Promise<Place> {
  return new Promise((ok, no) => {
    if (!navigator.geolocation) return no(new Error('Location is not available. Type it instead.'))
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => api(`/api/geo?lat=${coords.latitude}&lon=${coords.longitude}`).then((d) => ok(d.places[0]), no),
      () => no(new Error('Could not get your location. Type it instead.')),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  })
}

export function PlaceInput({ value, onChange, placeholder, square, extras = [], locate }: {
  value: Place | null; onChange: (p: Place | null) => void; placeholder: string; square?: boolean; extras?: Item[]; locate?: boolean
}) {
  const [text, setText] = useState(value?.label ?? '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const id = useId()

  useEffect(() => { if (value) setText(value.label) }, [value])

  const query = value && text === value.label ? '' : text.trim()
  const { found, state, setState } = usePlaceSearch(query)
  useEffect(() => setActive(0), [query])

  const pick = (p: Place) => {
    const clean = { label: p.label, lat: p.lat, lon: p.lon }
    onChange(clean)
    setText(clean.label)
    setOpen(false)
    ;(document.activeElement as HTMLElement | null)?.blur()
  }

  const current = () => {
    setState('busy')
    currentPlace().then((p) => { setState('idle'); pick(p) }).catch((e) => setState(e.message))
  }

  const items: Item[] = query.length >= 2
    ? found.map((p) => ({ ...p, icon: <MapPin size={16} aria-hidden /> }))
    : open
      ? [...extras, ...stored<Place[]>('raj-drives-places', []).filter((p) => !extras.some((e) => e.label === p.label)).map((p) => ({ ...p, icon: <History size={16} aria-hidden /> }))]
      : []

  return (
    <div className="place">
      <span className={square ? 'dot sq' : 'dot'} />
      <input
        role="combobox" aria-expanded={open} aria-controls={id} aria-label={placeholder} placeholder={placeholder}
        autoComplete="off" value={text}
        onFocus={(e) => { setOpen(true); e.target.select() }}
        onBlur={() => setOpen(false)}
        onChange={(e) => { setText(e.target.value); setOpen(true); if (value) onChange(null) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
          if (e.key === 'Enter' && open && items[active]) { e.preventDefault(); pick(items[active]) }
          if (e.key === 'Escape') setOpen(false)
        }}
      />
      {text && <button type="button" className="clear" aria-label="Clear" onClick={() => { setText(''); onChange(null) }}><X size={18} aria-hidden /></button>}
      {open && (
        <ul className="menu" id={id} role="listbox" onMouseDown={(e) => e.preventDefault()}>
          {locate && query.length < 2 && <li onClick={current}><LocateFixed size={16} aria-hidden />Use my current location</li>}
          {items.map((p, i) => (
            <li key={p.label} role="option" aria-selected={i === active} className={i === active ? 'on' : ''} onClick={() => pick(p)}>
              <span>{p.icon}</span><span>{p.label}{p.hint && <span className="muted small"> · {p.hint}</span>}</span>
            </li>
          ))}
          {state === 'busy' && <li className="muted">Searching…</li>}
          {state !== 'busy' && state !== 'idle' && <li className="muted">{state}</li>}
        </ul>
      )}
    </div>
  )
}
