/* Офлайн-работа и уведомления в мобильном браузере (только при размещении на https). */
const CACHE = 'plantpal-v5';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/base.css', 'css/components.css', 'css/screens.css',
  'js/i18n/index.js', 'js/i18n/ru.js', 'js/i18n/uk.js', 'js/i18n/en.js', 'js/logic.js', 'js/store.js', 'js/notifications.js',
  'js/art.js', 'js/ui.js', 'js/screens/home.js', 'js/screens/plants.js', 'js/screens/reminders.js', 'js/screens/options.js',
  'js/plant-form.js', 'js/app.js', 'js/games.js', 'js/theme.js', 'js/progress.js', 'js/ai.js', 'js/tour.js', 'css/tour.css', 'js/screens/rewards.js', 'css/garden.css', 'css/theme.css', 'js/screens/games.js', 'css/games.css', 'assets/avatar.svg', 'assets/icon-192.png', 'assets/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request)));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow('./'))));
});
