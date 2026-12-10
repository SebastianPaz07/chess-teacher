/* Service worker de ChezzClub: permite instalar la app y abrirla sin internet.
   Solo guarda archivos del propio sitio; Supabase y otros dominios no se tocan. */
const CACHE = 'chezzclub-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add('/')).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const save = (key, res) => {
  if (res.ok) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(key, copy));
  }
  return res;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Páginas: primero la red (para ver la última versión); sin internet, la copia guardada
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => save('/', res))
        .catch(() => caches.match('/')),
    );
    return;
  }

  // Archivos con hash e iconos: no cambian, se sirven desde la caché
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(request).then((hit) =>
        hit ??
        // Un asset borrado devuelve index.html (redirect de Netlify): no guardarlo
        fetch(request).then((res) => (res.headers.get('content-type')?.includes('text/html') ? res : save(request, res))),
      ),
    );
  }
});
