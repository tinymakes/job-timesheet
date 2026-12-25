// Der Rollout ersetzt "dev" durch den Commit. So lädt jedes Gerät jede neue Fassung.
const CACHE = 'job-timesheet-324cb6f3c9467e6f05c05a93eb38b67576e36d7d';
const FILES = ['./', 'index.html', 'boot.js', 'web.js', 'web_bg.wasm', 'app.css', 'icon.svg', 'manifest.webmanifest',
  'fonts/operator-display.0566c7b4.woff2', 'fonts/operator-sans.8f93283d.woff2'];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('job-timesheet-') && n !== CACHE).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r ?? fetch(e.request))); });
