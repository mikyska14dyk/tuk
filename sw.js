/* Ťuk — upozornění */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  var opt = { body: d.body || '', icon: 'icon-180.png', badge: 'icon-180.png', data: { url: d.url || './' } };
  e.waitUntil(self.registration.showNotification(d.title || 'Ťuk', opt));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ('focus' in cs[i]) { try { cs[i].postMessage({ tukGo: url }); } catch (err) {} return cs[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
