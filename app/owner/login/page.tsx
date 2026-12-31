'use client'
import { useState } from 'react'
import { api } from '@/components/api'
import { Logo } from '@/components/Logo'

export default function Login() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <>
      <header className="top"><Logo /></header>
      <form className="page stack" style={{ maxWidth: 420 }} onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        try {
          await api('/api/owner/login', { method: 'POST', json: { password } })
          location.href = '/owner'
        } catch (err: any) {
          setError(err.message)
          setBusy(false)
        }
      }}>
        <h1>Owner login</h1>
        <p className="muted">You stay logged in on this device.</p>
        <label className="field">Password<input type="password" required autoFocus autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn block" disabled={busy}>Log in</button>
      </form>
    </>
  )
}
