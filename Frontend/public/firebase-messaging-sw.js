// Shows phone / desktop notifications sent by the server while the app is closed or in the background.
self.addEventListener('push', (event) => {
  let d
  try { d = event.data.json().data } catch { return }
  if (!d?.title) return
  event.waitUntil((async () => {
    const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    // the open app already shows its own card for this one
    if (pages.some((p) => p.visibilityState === 'visible' && new URL(p.url).pathname.startsWith(d.area))) return
    await self.registration.showNotification(d.title, { body: d.body, icon: '/icon-192.png', badge: '/icon-192.png', image: d.image || undefined, tag: d.tag, data: { link: d.link },
      // a new order stays on the lock screen and vibrates longer; the sound is the phone's own notification sound
      ...(d.urgent ? { requireInteraction: true, silent: false, vibrate: [500, 200, 500, 200, 500, 200, 800] } : { vibrate: [200, 100, 200] }) })
  })())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.link || '/', self.location.origin).href
  event.waitUntil((async () => {
    const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const open = pages.find((p) => p.url === url)
    return open ? open.focus() : self.clients.openWindow(url)
  })())
})
