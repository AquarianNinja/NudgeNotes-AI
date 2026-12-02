/* Service worker: Web Push for notes-ready, processing and bot alerts (APP01-F007.2, APP07-F017.4).
   Payloads carry only titles and links — never meeting content. */
self.addEventListener('push', (event) => {
  let data = { title: 'Nudge Notes', body: '', link: '/' };
  try {
    data = Object.assign(data, event.data ? event.data.json() : {});
  } catch (e) {
    /* ignore malformed payloads */
  }
  event.waitUntil(self.registration.showNotification(data.title, { body: data.body, data: { link: data.link }, icon: '/icon.svg', badge: '/icon.svg' }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          c.navigate(link);
          return c.focus();
        }
      }
      return self.clients.openWindow(link);
    }),
  );
});
