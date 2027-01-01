const CACHE = 'tablebook-shell-v6';
const FILES = [
  './index.html', './style.css?v=6', './recipes.js', './app.js?v=6', './manifest.webmanifest',
  './assets/icon-192.png', './assets/icon-512.png', './assets/salmon.jpg', './assets/lamb.jpg',
  './assets/cover-baking.jpg', './assets/cover-garden.jpg', './assets/cover-seafood.jpg',
  './assets/cover-roasting.jpg', './assets/cover-pantry.jpg'
];
const localFiles = new Set(FILES.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('tablebook-shell-') && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.open(CACHE).then(cache => cache.match('./index.html'))));
  } else if (localFiles.has(request.url)) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(request)) || fetch(request)));
  }
});
