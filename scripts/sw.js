// VERSION and FILES are provided by build-pwa.mjs.
const prefix = 'xv6-study-tty-'
const cacheName = prefix + VERSION
const root = self.registration.scope
const paths = new Map(Object.keys(FILES).map(name => [new URL(name, root).pathname, name]))
paths.set(new URL(root).pathname, 'index.html')

self.addEventListener('install', event => {
  // An incomplete release cannot replace a working offline copy. Wait for
  // existing windows to close before activating, preserving live simulations.
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(
    Object.entries(FILES).map(([name, integrity]) =>
      new Request(new URL(name, root), {cache: 'reload', integrity}))
  )))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(k => k.startsWith(prefix) && k !== cacheName).map(k => caches.delete(k)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  const name = paths.get(url.pathname)
  if (request.method !== 'GET' || url.origin !== self.location.origin || !name) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    return await cache.match(new URL(name, root)) || fetch(request)
  })())
})
