// Lets the app open without a connection: use the network when it answers, otherwise the last saved copy.
const CACHE = 'climber-5';
const FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'css/style.css', 'vendor/preact-htm.js',
  'fonts/archivo-latin-standard-normal.woff2', 'fonts/archivo-latin-ext-standard-normal.woff2',
  ...['app', 'ui', 'clips', 'workout', 'store', 'drive', 'decks', 'exercises', 'poses', 'figure'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('climber-') && x !== CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
