const CACHE_PREFIX = 'ai-cert-quest-';
const CACHE_NAME = CACHE_PREFIX + 'v1';
const shell = [
  './', './index.html', './style.css', './app.js', './game.js', './catalog.js',
  './manifest.webmanifest', './assets/icon-192.png', './assets/icon-512.png',
  './assets/pixelify.woff2', './assets/sky.png', './assets/terrain.png', './assets/hero.png',
  './assets/block.png', './assets/coin.png', './assets/flag.png', './assets/star.png',
  './assets/castle.png', './assets/trophy.png',
];
const scope = self.registration.scope;
const appURLs = new Set(shell.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME)
    .then(cache => cache.addAll(shell.map(path => new Request(new URL(path, scope), { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  url.search = '';
  if (request.method !== 'GET' || !appURLs.has(url.href)) return;
  // Serve the versioned app shell as one release and let service-worker updates swap it atomically.
  event.respondWith(caches.open(CACHE_NAME).then(async cache => (await cache.match(url.href)) ?? fetch(request)));
});
