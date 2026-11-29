/* RENIVYA — service worker.
 * - Navegación: al instante con la app guardada; la versión publicada se descarga por detrás.
 * - Recursos estáticos propios (/assets, /icons) y fuentes: caché primero.
 * - Fotos de las noticias guardadas: desde la caché del dispositivo (para leer sin conexión).
 * - Nunca cachea las noticias (data/app.json, data/snapshot.json): siempre se piden a la red;
 *   sin conexión, la app sigue mostrando las que ya guardó en el dispositivo.
 */
// VERSION y PRECACHE los rellena scripts/postbuild.mjs en cada publicación.
const VERSION = 'renivya-dev'
const PRECACHE = []
// Rutas relativas al alcance del service worker (funciona en / y en /Renivya/).
const BASE = new URL(self.registration.scope).pathname
const SHELL = ['./', './index.html', './manifest.webmanifest', './favicon.svg', './icons/apple-touch-icon.png', './icons/icon-192.png']
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']
// Fotos de las noticias guardadas (las guarda la app al pulsar Guardar): se sirven sin conexión.
const SAVED_PHOTOS = 'renivya-saved'

self.addEventListener('install', (event) => {
  // Toda la app (incluidas las pantallas que se cargan bajo demanda) queda disponible sin conexión.
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll([...new Set([...SHELL, ...PRECACHE])].map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())) // addAll rechaza URLs duplicadas
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== SAVED_PHOTOS).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  )
})

async function cacheFirst(request) {
  // ignoreVary: el servidor marca los archivos con "Vary" y, sin esto, la copia guardada no
  // se encontraba sin conexión (la app no arrancaba aunque lo tenía todo en el dispositivo).
  const cached = (await caches.match(request, { ignoreVary: true })) || (await caches.match(request.url, { ignoreVary: true }))
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok || response.type === 'opaque') {
    const cache = await caches.open(VERSION)
    cache.put(request, response.clone())
  }
  return response
}

async function refreshShell(request) {
  const response = await fetch(request.url, { cache: 'no-store', credentials: 'same-origin' })
  if (response.ok) {
    const cache = await caches.open(VERSION)
    await cache.put(`${BASE}index.html`, response.clone())
  }
  return response
}

/**
 * Abrir la app: al instante con la versión guardada en el dispositivo (sin esperar a la red,
 * que con mala cobertura dejaba la pantalla en blanco), y por detrás se descarga la publicada.
 * Si hay versión nueva, la propia app lo detecta y se actualiza sola.
 * Las páginas de noticia con vista previa (story/<id>/) se piden a la red si no hay copia.
 */
async function shellFirstNavigation(event) {
  const { request } = event
  const cached = (await caches.match(`${BASE}index.html`, { ignoreVary: true })) || (await caches.match(BASE, { ignoreVary: true }))
  const fresh = refreshShell(request)
  if (cached) {
    event.waitUntil(fresh.catch(() => {}))
    return cached
  }
  try {
    return await fresh
  } catch {
    return Response.error()
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(shellFirstNavigation(event))
    return
  }
  if (url.origin === self.location.origin && ['assets/', 'icons/', 'geo/'].some((p) => url.pathname.startsWith(BASE + p))) {
    event.respondWith(cacheFirst(request))
    return
  }
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(cacheFirst(request))
    return
  }
  if (request.destination === 'image' && url.origin !== self.location.origin) {
    event.respondWith(
      caches.open(SAVED_PHOTOS).then((c) => c.match(request.url, { ignoreVary: true })).then((hit) => hit || fetch(request))
    )
  }
})

// Avisos de última hora (los envía GitHub Actions con Web Push).
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { title: 'RENIVYA', body: event.data?.text() || '' }
  }
  const title = data.title || 'RENIVYA'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      icon: `${BASE}icons/icon-192.png`,
      badge: `${BASE}icons/favicon-32.png`,
      tag: data.tag || 'renivya',
      data: { url: data.url || BASE },
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || BASE, self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          c.navigate?.(url)
          return c.focus()
        }
      }
      return self.clients.openWindow(url)
    })
  )
})
