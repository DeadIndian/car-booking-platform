import { api } from './api'

export type PushState = 'on' | 'off' | 'blocked' | 'unsupported'

const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

export async function pushState(): Promise<PushState> {
  if (!supported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription()
  if (!sub || Notification.permission !== 'granted') return 'off'
  // Re-register each time: the server may have lost or pruned it.
  await api('/api/owner/push', { method: 'POST', json: { subscription: sub.toJSON() } }).catch(() => {})
  return 'on'
}

export async function enablePush() {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications were not allowed')
  const { publicKey } = await api('/api/owner/push')
  const bytes = Uint8Array.from(atob(publicKey.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes })
  await api('/api/owner/push', { method: 'POST', json: { subscription: sub.toJSON() } })
}

export async function disablePush() {
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription()
  if (!sub) return
  await api('/api/owner/push', { method: 'DELETE', json: { endpoint: sub.endpoint } })
  await sub.unsubscribe()
}
