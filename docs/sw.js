// App ki files phone mein rakhta hai taake net ke baghair bhi khule. Data Firestore khud sambhalta hai.
const CACHE = 'dukan-v14';
const FILES = ['./', 'styles.css', 'app.js', 'util.js', 'voice.js', 'roman.js', 'store-firebase.js', 'store-demo.js', 'firebase-config.js', 'vendor/firebase.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('dukan-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/__/')) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  // Pehle phone wali copy (foran khule), peeche se nayi copy agli dafa ke liye
  e.respondWith(caches.open(CACHE).then(async c => {
    const old = await c.match(key);
    const fresh = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
    if (old) { e.waitUntil(fresh.catch(() => {})); return old; }
    return fresh;
  }));
});
