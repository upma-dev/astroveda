// Shows phone / desktop notifications sent by the server while the app is closed or in the background.
self.addEventListener('push', (event) => {
  let d
  try { d = event.data.json().data } catch { return }
  if (!d?.title) return
  event.waitUntil((async () => {
    const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    // the open app already shows its own card for this one
    if (pages.some((p) => p.visibilityState === 'visible' && new URL(p.url).pathname.startsWith(d.area))) return
    // the call was answered elsewhere, missed or cancelled: stop ringing
    if (d.stopRing) for (const n of await self.registration.getNotifications()) if (n.data?.ring) n.close()
    const show = () => self.registration.showNotification(d.title, { body: d.body, icon: '/icon-192.png', badge: '/icon-192.png', image: d.image || undefined, tag: d.tag, data: { link: d.link, ring: Boolean(d.ring) },
      // a new order stays on the lock screen and vibrates longer; the sound is the phone's own notification sound
      ...(d.silent ? { silent: true, requireInteraction: Boolean(d.stay) } // a silent one may not vibrate either
        : d.urgent ? { requireInteraction: true, silent: false, vibrate: [500, 200, 500, 200, 500, 200, 800] } : { vibrate: [200, 100, 200], requireInteraction: Boolean(d.stay) }), // stay: on the screen until the person removes it
      ...(d.ring ? { renotify: true } : {}) })
    await show()
    // a website cannot play its own ringtone while closed, so the notification is sounded again every few seconds
    // until the person taps or swipes it away, or about 40 seconds have passed
    for (let i = 0; d.ring && i < 9; i += 1) {
      await new Promise((done) => setTimeout(done, 4000))
      if (!(await self.registration.getNotifications({ tag: d.tag })).length) return
      await show()
    }
  })())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.link || '/', self.location.origin).href
  event.waitUntil((async () => {
    const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const open = pages.find((p) => p.url === url)
    // the mark tells the app that a notification opened this page, so it stays here and does not go to its home page
    return open ? open.focus() : self.clients.openWindow(url.includes('#') ? url : `${url}#notice`)
  })())
})
