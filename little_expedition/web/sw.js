// The server fills in the version and the file list.
const V = 'le-__VERSION__', MEDIA = 'le-media', FILES = "__FILES__";
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(['./', ...FILES.map(f => './' + f)].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('le-') && k !== V && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const media = async r => { const c = await caches.open(MEDIA), hit = await c.match(r.url); if (hit) return hit; const n = await fetch(r.url, { credentials: 'same-origin' }); if (n.status === 200) await c.put(r.url, n.clone()); return n; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const path = u.pathname.slice(base.pathname.length);
  if (path.startsWith('api/')) return; // the app stores the data itself
  if (path.startsWith('media/')) return e.respondWith(media(e.request));
  e.respondWith(caches.open(V).then(c => c.match(path ? './' + path : './')).then(r => r || fetch(e.request)));
});
// Fetch photos and recorded stories in advance, for on the road.
self.addEventListener('message', e => { if (e.data?.media) e.waitUntil((async () => { for (const n of e.data.media) try { await media({ url: new URL('media/' + n, self.registration.scope).href }); } catch { return; } })()); });
