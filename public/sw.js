/**
 * Minimal service worker - exists to satisfy PWA installability (Chrome/
 * Android require a fetch handler before offering the install prompt).
 * Strategy: network-first for same-origin requests, falling back to a
 * cached copy when offline. Bump CACHE_NAME when the app-shell list below
 * changes, same convention as the ?v=1.9.3 cache-busting on css/js links.
 */

const CACHE_NAME = 'wrapme-shell-v1';

const APP_SHELL = [
    '/',
    '/index.html',
    '/css/style.css',
    '/js/app.js',
    '/js/config.js',
    '/js/engine.js',
    '/js/temperatureUtils.js',
    '/js/validationRules.js',
    '/js/scoringUtils.js',
    '/js/generationHelpers.js',
    '/js/itemBuilder.js',
    '/images/wrap-me-app.png',
    '/images/icon-192.png',
    '/images/icon-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_SHELL))
            .catch(() => {}) // Don't block install if a shell asset 404s
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Only handle same-origin GET requests - let weather/geocoding API calls
    // and everything else pass straight through untouched
    if (event.request.method !== 'GET' || url.origin !== self.location.origin) {
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                const copy = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                return response;
            })
            .catch(() =>
                caches.match(event.request).then((cached) => cached || Response.error())
            )
    );
});
