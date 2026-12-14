// VERSION and FILES are provided by build-pwa.mjs.
const prefix = 'xv6-study-tty-'
const cacheName = prefix + VERSION
const root = self.registration.scope
const paths = new Map(Object.keys(FILES).map(name => [new URL(name, root).pathname, name]))
paths.set(new URL(root).pathname, 'index.html')

self.addEventListener('install', event => {
  // A release only becomes available after every asset passes integrity checks.
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    await cache.addAll(Object.entries(FILES).map(([name, integrity]) =>
      new Request(new URL(name, root), {cache: 'reload', integrity})))

    // Old pages cannot ask a waiting worker to activate. Let the next navigation
    // use the new cache without reloading any already-open simulations.
    if (self.registration.active) {
      const previous = (await caches.keys()).find(key => key.startsWith(prefix) && key !== cacheName)
      if (previous) {
        const page = await caches.match(new URL('index.html', root), {cacheName: previous})
        if (page && !(await page.text()).includes('id="appUpdate"')) await self.skipWaiting()
      }
    }
  })())
})

// Otherwise the browser waits for the current windows to close.
self.addEventListener('message', event => {
  if (event.data === 'APPLY_UPDATE') event.waitUntil(self.skipWaiting())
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
