const CACHE = 'raj-drives-v2'
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/offline.html', '/icon.svg'])))
  self.skipWaiting()
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
// Pages always come from the network (prices and availability change); only show a fallback offline.
self.addEventListener('fetch', (e) => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html')))
})
self.addEventListener('push', (e) => {
  const d = e.data?.json() ?? {}
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title ?? 'Raj Drives', { body: d.body, icon: '/icon-192.png', badge: '/badge.png', data: d.url, vibrate: [200, 100, 200], requireInteraction: true }),
    self.clients.matchAll({ type: 'window' }).then((list) => list.forEach((c) => c.postMessage('refresh'))),
  ]))
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = new URL(e.notification.data || '/owner', self.location.origin).href
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async (list) => {
    const open = list.find((c) => new URL(c.url).pathname.startsWith('/owner'))
    if (open) return (await open.navigate(url))?.focus()
    return self.clients.openWindow(url)
  }))
})
