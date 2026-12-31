'use client'
import { ArrowLeft, ArrowRight, CalendarDays, Camera, CarFront, Clock, Cog, FileText, Fuel, History, IdCard, LocateFixed, MapPin, Minus, Plus, Star, Building2, Users, X, Upload } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { api, store, stored } from '@/components/api'
import { Calendar } from '@/components/Calendar'
import { CarPic } from '@/components/CarPic'
import { Logo } from '@/components/Logo'
import { currentPlace, rememberPlace, usePlaceSearch } from '@/components/PlaceInput'
import { InstallButton } from '@/components/Pwa'
import { RouteMap } from '@/components/RouteMap'
import { addDays, fmtDate, inr, normalizePhone, parseLocal, suggestDays, toLocal, waLink, type Car, type Place } from '@/lib/core'
import type { Business } from '@/lib/settings'

type Priced = Car & { price: number }
type Route = { km: number; minutes: number; rough: boolean; line: [number, number][] }
const STEPS = ['cars', 'you', 'licence'] as const
type Step = 'home' | 'search' | 'when' | (typeof STEPS)[number]

const HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]
const clock = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`
const stamp = (day: string, hour: number) => `${day}T${String(hour).padStart(2, '0')}:00`
const isFuture = (day: string, hour: number) => parseLocal(stamp(day, hour))!.getTime() > Date.now()
const short = (p: Place) => p.label.split(',')[0]
const rest = (p: Place) => p.label.split(',').slice(1).join(',').trim()
const savedPlaces = () => stored<Place[]>('raj-drives-places', []).filter((p) => p.label !== 'Around town')
const duration = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`)
const plural = (n: number) => `${n} day${n > 1 ? 's' : ''}`

async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file
  try {
    const img = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = img.width * scale
    canvas.height = img.height * scale
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.82))
    return blob ? new File([blob], 'licence.jpg', { type: 'image/jpeg' }) : file
  } catch {
    return file
  }
}

function Specs({ car }: { car: Car }) {
  return (
    <span className="specs">
      <span title="Seats"><Users size={13} aria-label="Seats" />{car.seats}</span>
      <span><Fuel size={13} aria-hidden />{car.fuel}</span>
      <span><Cog size={13} aria-hidden />{car.transmission}</span>
    </span>
  )
}

function Item({ icon, title, sub, onClick }: { icon: React.ReactNode; title: string; sub?: string; onClick: () => void }) {
  return (
    <button type="button" className="item" onClick={onClick}>
      <i aria-hidden>{icon}</i>
      <span className="grow"><b>{title}</b>{sub && <small>{sub}</small>}</span>
    </button>
  )
}

export function Booking({ business }: { business: Business }) {
  const router = useRouter()
  const office: Place = { label: business.officeLabel, lat: business.officeLat, lon: business.officeLon }
  const [step, setStep] = useState<Step>('home')
  const [from, setFrom] = useState<Place>(office)
  const [to, setTo] = useState<Place | null>(null)
  const [field, setField] = useState<'from' | 'to'>('to')
  const [text, setText] = useState('')
  const [route, setRoute] = useState<Route | null>(null)
  const [days, setDays] = useState(1)
  const [daysTouched, setDaysTouched] = useState(false)
  const [day, setDay] = useState('')
  const [hour, setHour] = useState(9)
  const [cars, setCars] = useState<Priced[] | null>(null)
  const [carId, setCarId] = useState<number | null>(null)
  const [filter, setFilter] = useState({ seats7: false, automatic: false })
  const [me, setMe] = useState({ name: '', phone: '', whatsapp: '', same: true, message: '', consent: false })
  const [licence, setLicence] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [website, setWebsite] = useState('')
  const [recent, setRecent] = useState<Place[]>([])
  const [mine, setMine] = useState<{ token: string; label: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [today, setToday] = useState('')

  useEffect(() => {
    const now = toLocal(new Date()).slice(0, 10)
    setToday(now)
    setDay(isFuture(now, 9) ? now : addDays(now, 1))
    setRecent(savedPlaces())
    setMe((m) => ({ ...m, ...stored('raj-drives-me', {}) }))
    setMine(stored('raj-drives-requests', []))
    // Keep Next's own history state: without it, the Back button reloads the page and loses the booking.
    history.replaceState({ ...history.state, step: 'home' }, '')
    const back = (e: PopStateEvent) => { setStep(e.state?.step ?? 'home'); setError('') }
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  }, [])

  const go = (s: Step) => {
    history.pushState({ ...history.state, step: s }, '')
    setStep(s)
    setError('')
  }

  const openSearch = (which: 'from' | 'to' = 'to') => {
    setField(which)
    setText('')
    if (step !== 'search') go('search')
  }

  const chooseTo = (p: Place | null) => {
    setTo(p)
    if (p) {
      rememberPlace(p)
      setRecent(savedPlaces())
    } else if (!daysTouched) setDays(1)
  }

  const choose = (p: Place) => {
    if (field === 'from') setFrom(p)
    else chooseTo(p)
    history.back()
  }

  // Route preview, used for the suggested number of days and the map.
  useEffect(() => {
    setRoute(null)
    if (!to) return
    let stale = false
    api<Route>('/api/route', { method: 'POST', json: { from, to } })
      .then((r) => {
        if (stale) return
        setRoute(r)
        if (!daysTouched) setDays(suggestDays(r.minutes))
      })
      .catch(() => {}) // only a hint: searching works without it
    return () => { stale = true }
  }, [from, to])

  const changeDays = (n: number) => {
    setDays(Math.min(30, Math.max(1, n)))
    setDaysTouched(true)
  }

  const query = step === 'search' ? text.trim() : ''
  const search = usePlaceSearch(query)

  const start = day ? stamp(day, hour) : ''
  const end = day ? stamp(addDays(day, days), hour) : ''
  // No destination means local driving.
  const trip = { from, to: to ?? { ...from, label: 'Around town' }, start, end }

  const pickDay = (d: string) => {
    setDay(d)
    if (!isFuture(d, hour)) setHour(HOURS.find((h) => isFuture(d, h)) ?? hour)
  }

  async function findCars() {
    if (!day || !isFuture(day, hour)) return setError('That pickup time has passed. Pick a later one.')
    setCars(null)
    setCarId(null)
    go('cars')
    try {
      setCars((await api('/api/quote', { method: 'POST', json: trip })).cars)
    } catch (e: any) {
      setError(e.message)
    }
  }

  const shown = useMemo(
    () => (cars ?? []).filter((c) => (!filter.seats7 || c.seats >= 7) && (!filter.automatic || c.transmission === 'Automatic')).sort((a, b) => a.price - b.price),
    [cars, filter])
  const car = cars?.find((c) => c.id === carId)

  async function pickFile(f?: File) {
    if (!f) return
    const small = await shrink(f)
    if (small.size > 5_000_000) return setError('That file is too large (max 5 MB)')
    setError('')
    setLicence(small)
    setPreview((old) => { URL.revokeObjectURL(old); return small.type.startsWith('image/') ? URL.createObjectURL(small) : '' })
  }

  function confirmMe() {
    if (me.name.trim().length < 2) return setError('Enter your name')
    if (!normalizePhone(me.phone)) return setError('Enter a valid 10-digit phone number')
    if (!me.same && !normalizePhone(me.whatsapp)) return setError('Enter a valid WhatsApp number')
    go('licence')
  }

  async function send() {
    if (!licence) return setError('Add a photo of your driving licence')
    if (!me.consent) return setError('Tick the box so we can check your licence')
    setBusy(true)
    setError('')
    const form = new FormData()
    form.set('data', JSON.stringify({ ...me, whatsapp: me.same ? '' : me.whatsapp, carId, trip }))
    form.set('licence', licence)
    form.set('website', website)
    try {
      const { token } = await api('/api/bookings', { method: 'POST', body: form })
      store('raj-drives-me', { name: me.name, phone: me.phone, whatsapp: me.whatsapp, same: me.same })
      store('raj-drives-requests', [{ token, label: `${car!.name} · ${fmtDate(parseLocal(start)!)}` }, ...mine].slice(0, 5))
      router.push(`/r/${token}?sent=1`)
    } catch (e: any) {
      setError(e.message)
      setBusy(false)
    }
  }

  // After a reload or a stray "forward", don't show a step whose data is gone.
  const view: Step = (step === 'you' || step === 'licence') && !car ? 'home' : step
  const at = STEPS.indexOf(view as any)
  const withMap = view === 'cars' && !!to

  let body: React.ReactNode
  let foot: React.ReactNode = null

  if (view === 'home') {
    const suggested = route ? suggestDays(route.minutes) : 0
    body = (
      <>
        <h1 style={{ fontSize: 34 }}>Rent a car</h1>
        <div className="stack" style={{ gap: 8 }}>
          <button type="button" className="pick" onClick={() => openSearch('from')}>
            <span className="mark" aria-hidden />
            <span className="grow"><small>Pickup location</small><b>{short(from)}</b></span>
          </button>
          <div className="row">
            <button type="button" className="pick grow" onClick={() => openSearch('to')}>
              <span className="mark sq" aria-hidden />
              <span className="grow"><small>Where to? (optional)</small><b className={to ? '' : 'muted'}>{to ? short(to) : 'Add destination'}</b></span>
            </button>
            {to && <button type="button" className="round" aria-label="Remove destination" onClick={() => chooseTo(null)}><X size={20} aria-hidden /></button>}
          </div>
          <button type="button" className="pick" onClick={() => go('when')}>
            <CalendarDays size={20} aria-hidden />
            <span className="grow"><small>Pickup date and time</small><b>{start ? fmtDate(parseLocal(start)!) : '…'}</b></span>
          </button>
          <div className="pick" role="group" aria-label="Number of days" style={{ cursor: 'default' }}>
            <Clock size={20} aria-hidden />
            <span className="grow"><small>How many days</small><b aria-live="polite">{plural(days)}</b></span>
            <button type="button" className="round step" aria-label="One day less" disabled={days <= 1} onClick={() => changeDays(days - 1)}><Minus size={18} aria-hidden /></button>
            <button type="button" className="round step" aria-label="One day more" disabled={days >= 30} onClick={() => changeDays(days + 1)}><Plus size={18} aria-hidden /></button>
          </div>
        </div>
        {end && <p className="muted small">Return by <b>{fmtDate(parseLocal(end)!)}</b></p>}
        {to && route && (
          <p className="note">
            {short(to)} is {route.km} km, about {duration(route.minutes)} each way. We suggest {plural(suggested)}.
            {days < suggested && <> <button type="button" className="link" onClick={() => changeDays(suggested)}>Use {plural(suggested)}</button></>}
          </p>
        )}
        <button type="button" className="btn block" onClick={findCars}>Search cars</button>
        {error && <p className="error" role="alert">{error}</p>}
        {business.popular.length > 0 && (
          <div className="stack" style={{ gap: 8 }}>
            <h3>Popular trips</h3>
            <div className="chips">
              {business.popular.map((p) => (
                <button type="button" key={p.label} className={`pill ${to?.label === p.label ? 'on' : ''}`} aria-pressed={to?.label === p.label} onClick={() => chooseTo(p)}>{short(p)}</button>
              ))}
            </div>
          </div>
        )}
        {mine.length > 0 && (
          <div>
            <h3>Your requests</h3>
            {mine.slice(0, 3).map((r) => <Item key={r.token} icon={<CarFront size={18} />} title={r.label} sub="Check status" onClick={() => router.push(`/r/${r.token}`)} />)}
          </div>
        )}
        <p className="muted small">Choose a car and we call you to confirm. You pay by our QR only after that.</p>
        <a className="muted small" href="/credits">Photo credits</a>
      </>
    )
  } else if (view === 'search') {
    const saved = [office, ...recent.filter((p) => p.label !== office.label)]
    body = (
      <>
        <label className="field-line">
          <span className={field === 'to' ? 'dot sq' : 'dot'} />
          <input
            autoFocus autoComplete="off" value={text}
            aria-label={field === 'from' ? 'Pickup location' : 'Destination'}
            placeholder={field === 'from' ? 'Pickup location' : 'Where to?'}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && search.found[0]) choose(search.found[0]) }}
          />
        </label>
        <div>
          {query.length >= 2 ? (
            <>
              {search.found.map((p) => <Item key={p.label} icon={<MapPin size={18} />} title={short(p)} sub={rest(p)} onClick={() => choose(p)} />)}
              {search.state !== 'idle' && <p className="muted small" style={{ padding: '12px 0' }}>{search.state === 'busy' ? 'Searching…' : search.state}</p>}
            </>
          ) : field === 'from' ? (
            <>
              <Item icon={<LocateFixed size={18} />} title="Use my current location" onClick={() => currentPlace().then(choose).catch((e) => setError(e.message))} />
              {saved.map((p) => <Item key={p.label} icon={p.label === office.label ? <Building2 size={18} /> : <History size={18} />} title={p.label === office.label ? 'Raj Drives office' : short(p)} sub={p.label === office.label ? p.label : rest(p)} onClick={() => choose(p)} />)}
            </>
          ) : (
            <>
              {recent.filter((p) => p.label !== office.label).map((p) => <Item key={p.label} icon={<History size={18} />} title={short(p)} sub={rest(p)} onClick={() => choose(p)} />)}
              {business.popular.filter((p) => !recent.some((r) => r.label === p.label)).map((p) => <Item key={p.label} icon={<Star size={18} />} title={short(p)} sub="Popular trip" onClick={() => choose(p)} />)}
            </>
          )}
        </div>
      </>
    )
  } else if (view === 'when') {
    body = (
      <>
        <h1>When do you need it?</h1>
        <Calendar today={today} value={day} days={days} onPick={pickDay} />
        <h3>Pickup time</h3>
        <div className="chips" role="group" aria-label="Pickup time">
          {HOURS.map((h) => (
            <button type="button" key={h} className={`pill ${hour === h ? 'on' : ''}`} aria-pressed={hour === h} disabled={!isFuture(day, h)}
              ref={hour === h ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'center' }) : undefined}
              style={{ opacity: isFuture(day, h) ? 1 : 0.35 }} onClick={() => setHour(h)}>{clock(h)}</button>
          ))}
        </div>
        <dl className="note kv">
          <dt>Pickup</dt><dd><b>{fmtDate(parseLocal(start)!)}</b></dd>
          <dt>Return</dt><dd><b>{fmtDate(parseLocal(end)!)}</b></dd>
        </dl>
      </>
    )
    foot = <button type="button" className="btn block" onClick={() => history.back()}>Done · {plural(days)}</button>
  } else if (view === 'cars') {
    body = (
      <>
        <button type="button" className="pick" onClick={() => history.back()}>
          <span className="grow">
            <b>{short(from)}{to && <> <ArrowRight size={14} aria-label="to" /> {short(to)}</>}</b>
            <small>{fmtDate(parseLocal(start)!)} · {plural(days)}{to && route ? ` · ${route.km} km` : ''}</small>
          </span>
          <span className="pill">Edit</span>
        </button>
        <h2>{cars ? `${shown.length} car${shown.length === 1 ? '' : 's'} for ${plural(days)}` : 'Finding cars…'}</h2>
        <div className="chips">
          <button type="button" className={`pill ${filter.seats7 ? 'on' : ''}`} onClick={() => setFilter({ ...filter, seats7: !filter.seats7 })}>7 seats</button>
          <button type="button" className={`pill ${filter.automatic ? 'on' : ''}`} onClick={() => setFilter({ ...filter, automatic: !filter.automatic })}>Automatic</button>
        </div>
        {!cars && !error && <><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></>}
        {shown.map((c) => (
          <button type="button" key={c.id} className={`car ${carId === c.id ? 'on' : ''}`} aria-pressed={carId === c.id} onClick={() => setCarId(c.id)}>
            <CarPic car={c} />
            <span>
              <b>{c.name}</b>
              <Specs car={c} />
              <span className="muted small" style={{ display: 'block' }}>{inr(c.rate_per_day)}/day</span>
            </span>
            <span style={{ textAlign: 'right' }}><b>{inr(c.price)}</b><span className="muted small" style={{ display: 'block' }}>total</span></span>
          </button>
        ))}
        {cars && !shown.length && <p className="note">{cars.length ? 'No car matches these filters.' : 'All cars are booked for these dates. Go back and try another date, or call us.'}</p>}
      </>
    )
    foot = <button type="button" className="btn block" disabled={!car} onClick={() => go('you')}>{car ? `Choose ${car.name} · ${inr(car.price)}` : 'Select a car'}</button>
  } else if (view === 'you') {
    body = (
      <>
        <div>
          <h1>Who's driving?</h1>
          <p className="muted small">We call this number to confirm your car.</p>
        </div>
        <label className="field">Full name<input name="name" autoComplete="name" enterKeyHint="next" value={me.name} onChange={(e) => setMe({ ...me, name: e.target.value })} /></label>
        <label className="field">Mobile number<input name="phone" type="tel" inputMode="tel" autoComplete="tel" enterKeyHint="done" placeholder="98765 43210…" onKeyDown={(e) => e.key === 'Enter' && confirmMe()} value={me.phone} onChange={(e) => setMe({ ...me, phone: e.target.value })} /></label>
        <label className="check"><input type="checkbox" checked={me.same} onChange={(e) => setMe({ ...me, same: e.target.checked })} />WhatsApp is on this number</label>
        {!me.same && <label className="field">WhatsApp number<input type="tel" inputMode="tel" value={me.whatsapp} onChange={(e) => setMe({ ...me, whatsapp: e.target.value })} /></label>}
      </>
    )
    foot = <button type="button" className="btn block" onClick={confirmMe}>Continue</button>
  } else {
    body = (
      <>
        <div>
          <h1>Add your licence</h1>
          <p className="muted small">Front side, with all text readable.</p>
        </div>
        <div className="upload">
          {preview ? <img src={preview} alt="Your licence preview" /> : licence ? <FileText size={44} aria-hidden /> : <IdCard size={44} aria-hidden />}
          {licence && !preview && <b>{licence.name}</b>}
          <div className="row wrap" style={{ justifyContent: 'center' }}>
            <label className="btn"><input type="file" accept="image/*" capture="environment" aria-label="Take a photo" onChange={(e) => pickFile(e.target.files?.[0])} /><Camera size={18} aria-hidden /> {licence ? 'Retake' : 'Take photo'}</label>
            <label className="btn ghost"><input type="file" accept="image/*,application/pdf" aria-label="Upload a file" onChange={(e) => pickFile(e.target.files?.[0])} /><Upload size={18} aria-hidden /> Upload file</label>
          </div>
        </div>
        <dl className="card kv">
          <dt>Car</dt><dd><b>{car!.name}</b></dd>
          <dt>Trip</dt><dd>{short(from)} <ArrowRight size={14} aria-label="to" /> {to ? short(to) : 'Around town'}</dd>
          <dt>Pickup</dt><dd>{fmtDate(parseLocal(start)!)}</dd>
          <dt>Return</dt><dd>{fmtDate(parseLocal(end)!)}</dd>
          <dt>Total</dt><dd><b>{inr(car!.price)}</b> ({inr(car!.rate_per_day)} × {plural(days)})</dd>
        </dl>
        <label className="field">Note for us (optional)<textarea rows={2} maxLength={500} value={me.message} onChange={(e) => setMe({ ...me, message: e.target.value })} /></label>
        <label className="check">
          <input type="checkbox" checked={me.consent} onChange={(e) => setMe({ ...me, consent: e.target.checked })} />
          I agree that Raj Drives may store my licence to verify this request. It is erased 30 days after the request closes.
        </label>
        <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden name="website" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </>
    )
    foot = <button type="button" className="btn block" disabled={busy} onClick={send}>{busy ? 'Sending…' : 'Send request · no payment now'}</button>
  }

  return (
    <main className={`flow ${withMap ? 'split' : ''}`}>
      <header className="top">
        <button type="button" className="brand" aria-label="Raj Drives home" onClick={() => view !== 'home' && go('home')}><Logo /></button>
        <div className="row">
          {view === 'home' && <InstallButton />}
          <a className="pill" href={`tel:+${business.phone}`}>Call</a>
          <a className="pill" href={waLink(business.whatsapp, 'Hi Raj Drives, I want to rent a car.')} target="_blank" rel="noreferrer">WhatsApp</a>
        </div>
      </header>
      {withMap && (
        <div className="stage">
          <RouteMap center={[office.lat, office.lon]} from={from} to={to} line={route?.line ?? null} />
        </div>
      )}
      <section className="sheet" key={view}>
        {view !== 'home' && (
          <header className="sheet-head">
            <button type="button" className="round" aria-label="Back" onClick={() => history.back()}><ArrowLeft size={20} aria-hidden /></button>
            {at >= 0 ? (
              <div className="progress" role="img" aria-label={`Step ${at + 1} of ${STEPS.length}`}>
                {STEPS.map((s, i) => <i key={s} className={i <= at ? 'done' : ''} />)}
              </div>
            ) : <h2>{view === 'when' ? 'Date and time' : field === 'from' ? 'Pickup' : 'Destination'}</h2>}
          </header>
        )}
        <div className="sheet-body">
          {body}
          {error && view !== 'home' && <p className="error" role="alert">{error}</p>}
        </div>
        {foot && <footer className="sheet-foot">{foot}</footer>}
      </section>
    </main>
  )
}
