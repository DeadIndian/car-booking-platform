'use client'
import { BellOff, BellRing } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from './api'
import { disablePush, enablePush, pushState, type PushState } from './notifications'

export function PushPanel({ compact }: { compact?: boolean }) {
  const [state, setState] = useState<PushState | null>(null)
  const [msg, setMsg] = useState('')
  useEffect(() => { pushState().then(setState).catch(() => setState('unsupported')) }, [])
  const run = (fn: () => Promise<unknown>) => async () => {
    setMsg('')
    try { await fn(); setState(await pushState()) } catch (e: any) { setMsg(e.message) }
  }
  if (!state || (compact && state === 'on')) return null
  return (
    <div className="card stack">
      <b className="row">{state === 'on' ? <><BellRing size={18} aria-hidden /> Notifications are on for this device</> : <><BellOff size={18} aria-hidden /> Get notified about new requests</>}</b>
      {state === 'unsupported' && <p className="small muted">This browser can't receive notifications. On iPhone, first tap Share → “Add to Home Screen”, then open Raj Drives from the home screen.</p>}
      {state === 'blocked' && <p className="small muted">Notifications are blocked. Allow them for this site in your browser settings.</p>}
      {state === 'off' && <button className="btn" onClick={run(enablePush)}>Turn on notifications</button>}
      {state === 'on' && (
        <div className="row wrap">
          <button className="btn ghost" onClick={run(async () => {
            const { sent } = await api('/api/owner/push', { method: 'POST', json: { test: true } })
            setMsg(sent ? 'Test sent' : 'Could not deliver the test. Turn notifications off and on again.')
          })}>Send test</button>
          <button className="btn ghost" onClick={run(disablePush)}>Turn off</button>
        </div>
      )}
      {msg && <p className="small" role="status">{msg}</p>}
    </div>
  )
}
