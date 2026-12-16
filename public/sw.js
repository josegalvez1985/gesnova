// Service worker mínimo de GESNOVA. No toca la API (otro origen) ni requests que no sean GET.
const VERSION = "gesnova-v1";
const DOCS = `${VERSION}-docs`;
const ASSETS = `${VERSION}-assets`;
const BASE = new URL("./", self.location).pathname;

const OFFLINE_HTML = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión — GESNOVA</title><style>body{font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f7f8fb;color:#1c2333;text-align:center;padding:1rem}@media(prefers-color-scheme:dark){body{background:#0e1320;color:#e8ecf6}}</style></head><body><main><h1>Sin conexión</h1><p>Sin conexión. Revisá tu internet y volvé a intentar.</p></main></body></html>`;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copia = res.clone(); caches.open(DOCS).then((c) => c.put(req, copia)); }
          return res;
        })
        .catch(async () =>
          (await caches.match(req)) ||
          (await caches.match(BASE, { cacheName: DOCS })) ||
          new Response(OFFLINE_HTML, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }),
        ),
    );
    return;
  }

  if (url.pathname.startsWith(`${BASE}assets/`)) {
    event.respondWith(
      caches.open(ASSETS).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
  }
});
