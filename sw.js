/**
 * Service Worker — Bhaskar Yadav Portfolio
 * ==========================================
 * Strategy:
 *   - App shell (index.html):            Cache-First, updated silently on every online visit.
 *   - Google Fonts stylesheets:          Stale-While-Revalidate (served instantly, revalidated silently).
 *   - Google Fonts woff2 files:          Cache-First (immutable once fetched — font files never change).
 *   - All other navigations:             Network-First, fall back to cached shell.
 *   - Non-GET requests:                  Always pass through to network (no caching).
 */

const CACHE_VERSION = 'v3';
const SHELL_CACHE   = `portfolio-shell-${CACHE_VERSION}`;
const FONTS_CACHE   = `portfolio-fonts-${CACHE_VERSION}`;

const SHELL_ASSETS = [
  './', 'index.html', 'work.html', 'assistant.html', 'kisan-lekha.html', 'skills.html', 'path.html', 'contact.html',
  'css/site.css', 'js/world.js', 'js/site.js',
];

const FONTS_STYLESHEET_PATTERN = /^https:\/\/fonts\.googleapis\.com\//;
const FONTS_FILE_PATTERN       = /^https:\/\/fonts\.gstatic\.com\//;

// ─────────────────────────────────────────────────────────────────────────────
// INSTALL — pre-cache the app shell
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => {
      return cache.addAll(SHELL_ASSETS).catch((err) => {
        console.warn('[SW] Pre-cache failed (OK on first offline visit):', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// ACTIVATE — clean up stale caches from previous SW versions
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((n) => n !== SHELL_CACHE && n !== FONTS_CACHE)
          .map((n) => {
            console.log('[SW] Deleting stale cache:', n);
            return caches.delete(n);
          })
      )
    ).then(() => self.clients.claim())
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// FETCH — route to the appropriate strategy
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = request.url;

  // Only intercept GET requests.
  if (request.method !== 'GET') return;

  // Bhaskar Builds is a site of its own with large pictures and films: not saved for offline use.
  if (url.startsWith(self.location.origin + '/bhaskar-builds')) return;

  // Google Fonts stylesheet (CSS) — Stale-While-Revalidate
  if (FONTS_STYLESHEET_PATTERN.test(url)) {
    event.respondWith(staleWhileRevalidate(request, FONTS_CACHE));
    return;
  }

  // Google Fonts binary files (woff2) — Cache-First (immutable)
  if (FONTS_FILE_PATTERN.test(url)) {
    event.respondWith(cacheFirst(request, FONTS_CACHE));
    return;
  }

  // HTML navigation requests — Network-First with shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(networkFirstWithShellFallback(request));
    return;
  }

  // Same-origin assets — Network-First with shell fallback
  if (url.startsWith(self.location.origin)) {
    event.respondWith(networkFirstWithShellFallback(request));
    return;
  }

  // All other external requests — pass through unmodified.
});

// ─────────────────────────────────────────────────────────────────────────────
// STRATEGY IMPLEMENTATIONS
// ─────────────────────────────────────────────────────────────────────────────

async function cacheFirst(request, cacheName) {
  const cache  = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const res = await fetch(request);
    if (res && res.status === 200) cache.put(request, res.clone());
    return res;
  } catch {
    return new Response('', { status: 503, statusText: 'Service Unavailable' });
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache  = await caches.open(cacheName);
  const cached = await cache.match(request);
  const networkFetch = fetch(request)
    .then((res) => {
      if (res && res.status === 200) cache.put(request, res.clone());
      return res;
    })
    .catch(() => {});
  return cached || networkFetch;
}

async function networkFirstWithShellFallback(request) {
  try {
    const res = await fetch(request);
    if (res && res.status === 200) {
      const cache = await caches.open(SHELL_CACHE);
      cache.put(request, res.clone());
    }
    return res;
  } catch {
    const cache  = await caches.open(SHELL_CACHE);
    let   cached = await cache.match(request);
    if (!cached && request.mode === 'navigate') {
      cached = (await cache.match('./')) || (await cache.match('index.html'));
    }
    if (cached) return cached;

    // Absolute last resort — minimal offline page (only shown if SW never cached shell).
    return new Response(
      `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Offline — Bhaskar Yadav</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:'Space Grotesk',system-ui,sans-serif;background:#0a0a0f;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:2rem}
    .icon{font-size:3rem;margin-bottom:1.5rem}
    h1{font-size:1.5rem;font-weight:600;margin-bottom:.75rem;color:#fff}
    p{font-size:.95rem;color:#94a3b8;line-height:1.6;max-width:400px}
    .hint{margin-top:2rem;padding:.75rem 1.25rem;background:rgba(168,85,247,.1);border:1px solid rgba(168,85,247,.25);border-radius:.5rem;font-size:.85rem;color:#c4b5fd}
  </style>
</head>
<body>
  <div>
    <div class="icon">📡</div>
    <h1>You're Offline</h1>
    <p>The portfolio couldn't load because there's no internet connection and the page hasn't been cached yet.</p>
    <div class="hint">Visit the site once while online — it will be available offline automatically.</div>
  </div>
</body>
</html>`,
      { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}
