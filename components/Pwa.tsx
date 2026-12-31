'use client'
import { useEffect, useState } from 'react'

let deferred: any = null

export function Pwa() {
  useEffect(() => {
    navigator.serviceWorker?.register('/sw.js').catch(() => {})
    const keep = (e: Event) => { e.preventDefault(); deferred = e; dispatchEvent(new Event('raj-drives-installable')) }
    addEventListener('beforeinstallprompt', keep)
    return () => removeEventListener('beforeinstallprompt', keep)
  }, [])
  return null
}

export function InstallButton() {
  const [mode, setMode] = useState<'' | 'prompt' | 'ios'>('')
  useEffect(() => {
    const check = () => {
      if (matchMedia('(display-mode: standalone)').matches) return setMode('')
      if (deferred) setMode('prompt')
      else if (/iphone|ipad|ipod/i.test(navigator.userAgent)) setMode('ios')
    }
    check()
    addEventListener('raj-drives-installable', check)
    return () => removeEventListener('raj-drives-installable', check)
  }, [])
  if (!mode) return null
  return (
    <button className="pill" onClick={async () => {
      if (mode === 'ios') return alert('To install: tap the Share button in Safari, then "Add to Home Screen".')
      deferred.prompt()
      await deferred.userChoice
      deferred = null
      setMode('')
    }}>Install app</button>
  )
}
