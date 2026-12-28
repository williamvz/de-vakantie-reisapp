// Versie en bestandslijst worden door de server ingevuld.
const V = 'reis-__VERSION__', MEDIA = 'reis-media', FILES = "__FILES__";
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(['./', ...FILES.map(f => './' + f)].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('reis-') && k !== V && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const media = async r => { const c = await caches.open(MEDIA), hit = await c.match(r.url); if (hit) return hit; const n = await fetch(r.url, { credentials: 'same-origin' }); if (n.status === 200) await c.put(r.url, n.clone()); return n; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), basis = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== basis.origin || !u.pathname.startsWith(basis.pathname)) return;
  const pad = u.pathname.slice(basis.pathname.length);
  if (pad.startsWith('api/')) return; // de app zelf bewaart de gegevens
  if (pad.startsWith('media/')) return e.respondWith(media(e.request));
  e.respondWith(caches.open(V).then(c => c.match(pad ? './' + pad : './')).then(r => r || fetch(e.request)));
});
// Foto's en ingesproken verhalen alvast binnenhalen voor onderweg.
self.addEventListener('message', e => { if (e.data?.media) e.waitUntil((async () => { for (const n of e.data.media) try { await media({ url: new URL('media/' + n, self.registration.scope).href }); } catch { return; } })()); });
