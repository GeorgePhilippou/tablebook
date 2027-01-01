const CACHE = 'tablebook-shell-v7';
const COVER_CACHE = 'tablebook-covers-v1';
const FILES = [
  './index.html', './style.css?v=7', './recipes.js', './app.js?v=7', './manifest.webmanifest',
  './assets/icon-192.png', './assets/icon-512.png', './assets/salmon.jpg', './assets/lamb.jpg',
  './assets/cover-baking.jpg', './assets/cover-garden.jpg', './assets/cover-seafood.jpg',
  './assets/cover-roasting.jpg', './assets/cover-pantry.jpg'
];
const localFiles = new Set(FILES.map(path => new URL(path, self.registration.scope).href));
const catalogUrl = new URL('./covers.json', self.registration.scope).href;

async function loadCoverFile(request, fresh) {
  const cache = await caches.open(COVER_CACHE);
  const cached = await cache.match(request);
  if (cached && !fresh) return cached;
  try {
    const response = await fetch(request);
    if (!response.ok) return cached || response;
    await cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    if (cached) return cached;
    throw error;
  }
}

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
  } else if (request.url === catalogUrl) {
    event.respondWith(loadCoverFile(request, true));
  } else if (/^assets\/custom-cover-[a-z0-9-]+\.jpg$/.test(request.url.slice(self.registration.scope.length))) {
    event.respondWith(loadCoverFile(request, false));
  } else if (localFiles.has(request.url)) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(request)) || fetch(request)));
  }
});
