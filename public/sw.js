// הגרסה מגיעה מ-package.json דרך כתובת הרישום: /sw.js?v=<version>
const APP_VERSION =
  new URL(self.location.href).searchParams.get("v") || "dev";
const STATIC_CACHE = `static-${APP_VERSION}`;
const DYNAMIC_CACHE = `dynamic-${APP_VERSION}`;

// URLs to cache on install
const STATIC_ASSETS = [
  "/",
  "/manifest.json",
  "/img/icons/android-chrome-192x192.png",
  "/img/icons/android-chrome-512x512.png",
  "/img/icons/apple-icon-180x180.png",
  "/img/icons/favicon-32x32.png",
  "/img/icons/favicon-16x16.png",
];

// Install
self.addEventListener("install", (event) => {
  self.skipWaiting();

  event.waitUntil(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const promises = STATIC_ASSETS.map(async (url) => {
        try {
          const req = new Request(url, { cache: "reload" });
          const response = await fetch(req);

          if (!response.ok) {
            throw new Error(`Status: ${response.status}`);
          }

          return cache.put(url, response);
        } catch (error) {
          console.warn(`[SW] נכשל בטעינת קובץ לקאש: ${url}`, error);
        }
      });

      return Promise.all(promises);
    }),
  );
});

// Activate
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((cacheName) => {
            if (
              cacheName !== STATIC_CACHE &&
              cacheName !== DYNAMIC_CACHE &&
              (cacheName.startsWith("radio-reka") ||
                cacheName.startsWith("static-") ||
                cacheName.startsWith("dynamic-"))
            ) {
              return caches.delete(cacheName);
            }
          }),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Fetch Handler
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // מתעלם מכל מה שהוא לא http/https (כמו chrome-extension://)
  if (!url.protocol.startsWith("http")) return;

  // התעלם מבקשות שאינן GET
  if (request.method !== "GET") return;

  // התעלם מקבצי Next.js דינמיים כדי לא לחסום את Webpack / Turbopack
  if (url.pathname.startsWith("/_next/")) return;

  // התעלם מסטרימינג של אודיו
  if (
    url.hostname.includes("streamtheworld.com") ||
    url.hostname.includes("omny.fm") ||
    url.pathname.endsWith(".mp3") ||
    url.pathname.endsWith(".aac")
  ) {
    return;
  }

  // ניווט (דפים) - Network First
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        async () => (await caches.match(request)) || (await caches.match("/")),
      ),
    );
    return;
  }

  // קבצים סטטיים (מקור זהה או Google Fonts בלבד) - Cache First
  const isCacheableOrigin =
    url.origin === self.location.origin ||
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com";

  if (
    isCacheableOrigin &&
    (STATIC_ASSETS.includes(url.pathname) ||
      request.destination === "image" ||
      request.destination === "font" ||
      request.destination === "style" ||
      request.destination === "script")
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;

        return fetch(request).then((networkResponse) => {
          if (
            networkResponse.ok ||
            (networkResponse.status === 0 && networkResponse.type === "opaque")
          ) {
            const responseClone = networkResponse.clone();
            caches
              .open(STATIC_CACHE)
              .then((cache) => cache.put(request, responseClone));
          }
          return networkResponse;
        });
      }),
    );
    return;
  }

  // ברירת מחדל
  event.respondWith(
    caches.match(request).then((response) => response || fetch(request)),
  );
});
