const CACHE = 'backrooms-v1'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

const fromNetwork = async (req) => {
  const res = await fetch(req)
  if (res.ok) {
    const cache = await caches.open(CACHE)
    await cache.put(req, res.clone())
  }
  return res
}

const fromCache = async (req) => (await caches.match(req)) ?? fromNetwork(req)

const networkFirst = (req) =>
  fromNetwork(req).catch(async () => (await caches.match(req)) ?? Response.error())

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  e.respondWith(
    url.pathname.startsWith('/assets/') ? fromCache(e.request) : networkFirst(e.request),
  )
})
