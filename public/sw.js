const VERSION = 'sila-v1'
const PAGES = `${VERSION}-pages`
const STATIC = `${VERSION}-static`
const TILES = `${VERSION}-tiles`
const TILES_MAX = 400

const PRECACHE = ['/', '/traffic', '/axes', '/services', '/profil', '/offline.html', '/manifest.json', '/icon.svg', '/apple-icon.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

async function trimCache(name, max) {
  const cache = await caches.open(name)
  const keys = await cache.keys()
  if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map((k) => cache.delete(k)))
}

async function cacheFirst(request, cacheName, max) {
  const cache = await caches.open(cacheName)
  const hit = await cache.match(request)
  if (hit) return hit
  const response = await fetch(request)
  if (response.ok || response.type === 'opaque') {
    cache.put(request, response.clone())
    if (max) trimCache(cacheName, max)
  }
  return response
}

async function networkFirstPage(request) {
  const cache = await caches.open(PAGES)
  try {
    const response = await fetch(request)
    if (response.ok) cache.put(request, response.clone())
    return response
  } catch {
    return (await cache.match(request)) || (await cache.match('/')) || (await cache.match('/offline.html'))
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  if (url.hostname === 'tile.openstreetmap.org') {
    event.respondWith(cacheFirst(request, TILES, TILES_MAX).catch(() => Response.error()))
    return
  }

  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin') || url.pathname === '/sw.js') return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request))
    return
  }

  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/images/') ||
    /\.(?:png|jpg|jpeg|svg|webp|ico|woff2?|json)$/.test(url.pathname)
  ) {
    event.respondWith(cacheFirst(request, STATIC).catch(() => Response.error()))
    return
  }

  // Charges RSC et données de navigation : réseau d'abord, copie locale si hors ligne.
  if (request.headers.get('RSC') || url.searchParams.has('_rsc')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) caches.open(PAGES).then((c) => c.put(request, response.clone()))
          return response
        })
        .catch(() => caches.match(request).then((hit) => hit || Response.error())),
    )
  }
})
