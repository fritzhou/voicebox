/* VoiceBox service worker. Covers the app and authentication pages only.
   The public landing page (index) is never cached or handled here.
   Supabase API calls are never cached, so data and login are always live. */
const VERSION = "v8";
const SHELL = "voicebox-shell-" + VERSION;
const RUNTIME = "voicebox-runtime-" + VERSION;
const SCOPE = self.registration.scope;
const SCOPE_PATH = new URL(SCOPE).pathname;

const PAGES = [
  "login", "forgot-password", "reset-password", "verify-email", "confirmed",
  "home", "complaint", "suggestion", "thank-you", "my-submissions",
  "profile", "staff-portal", "error-logs", "offline"
];
const ASSETS = [
  "app.css", "notifications-widget.css", "pwa.css",
  "supabase-client.js", "error-logger.js", "notifications-widget.js", "pwa.js",
  "favicon.ico", "megaphone.png", "submission-flow.js", "manifest.webmanifest",
  "icons/vb-icon-192.png", "icons/vb-icon-512.png", "icons/vb-apple-touch-icon.png", "icons/vb-logo-256.png", "icons/vb-favicon-32.png"
];
const CDN_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];
const REQUIRED = ["login", "offline"];

const rel = (url) => new URL(url).pathname.slice(SCOPE_PATH.length).replace(/^\/+/, "");
const isLanding = (url) => ["", "index", "index.html"].includes(rel(url));
const pageKey = (url) => SCOPE + rel(url).replace(/\.html$/, "");

// Rebuild a response that went through a redirect (e.g. cleanUrls) so it can be reused for navigations.
async function clean(res) {
  if (!res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    const failed = [];
    await Promise.all([
      ...PAGES.map(async (p) => {
        try {
          const res = await fetch(SCOPE + p + ".html", { cache: "reload" });
          if (!res.ok) throw new Error(res.status);
          await cache.put(SCOPE + p, await clean(res));
        } catch (e) { failed.push(p); }
      }),
      ...ASSETS.map(async (a) => {
        try {
          const res = await fetch(SCOPE + a, { cache: "reload" });
          if (res.ok) await cache.put(SCOPE + a, res);
        } catch (e) { /* non-critical */ }
      })
    ]);
    if (REQUIRED.some((p) => failed.includes(p))) throw new Error("Precache failed");
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => ![SHELL, RUNTIME].includes(k)).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function fetchWithTimeout(req, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  return fetch(req, { signal: ctrl.signal }).finally(() => clearTimeout(t));
}

async function handleNavigation(req) {
  const cache = await caches.open(SHELL);
  const key = pageKey(req.url);
  try {
    const res = await fetchWithTimeout(req, 6000);
    if (res.ok && res.type === "basic" && !res.redirected) cache.put(key, res.clone());
    return res;
  } catch (e) {
    return (await cache.match(key)) || (await cache.match(SCOPE + "offline")) ||
      new Response("You are offline.", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

// Own files: always try the network first so a new deploy shows up immediately,
// and fall back to the cache only when offline.
async function networkFirstAsset(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await fetchWithTimeout(req, 5000);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    return (await cache.match(req)) || Response.error();
  }
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(req);
  const network = fetch(req).then((res) => {
    if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
    return res;
  }).catch(() => null);
  return cached || (await network) || new Response("", { status: 504 });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    if (CDN_HOSTS.includes(url.hostname)) event.respondWith(staleWhileRevalidate(req, RUNTIME));
    return; // Supabase API and storage go straight to the network
  }

  if (req.mode === "navigate") {
    if (isLanding(req.url)) return; // public landing page stays outside the PWA
    event.respondWith(handleNavigation(req));
    return;
  }

  if (rel(req.url) === "sw.js") return;
  if (/\.(css|js|png|ico|svg|webmanifest|woff2?)$/i.test(url.pathname)) {
    event.respondWith(networkFirstAsset(req));
  }
});
