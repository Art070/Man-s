'use strict';
// Зона кэша привязана к каталогу сайта, чтобы проекты на GitHub Pages не мешали друг другу.
const prefix = 'chistye-dni:' + self.registration.scope + ':';
const cacheName = prefix + 'v2';
const shell = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const address = (path) => new URL(path, self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(shell.map((path) => new Request(address(path), { cache: 'reload' })));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(prefix) && name !== cacheName)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

// Кэшируем только собственные статические файлы. Снимки хранятся в localStorage страницы.
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const url = new URL(request.url);
  const isHome =
    request.mode === 'navigate' &&
    [address('./'), address('./index.html')].includes(url.origin + url.pathname);
  const key = isHome ? address('./index.html') : url.href;
  if (!shell.some((path) => address(path) === key)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const cached = await cache.match(key);
      return cached || fetch(request);
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const existing = windows.find((client) => client.url.startsWith(self.registration.scope));
      if (existing) return existing.focus();
      return self.clients.openWindow(address('./index.html'));
    })(),
  );
});
