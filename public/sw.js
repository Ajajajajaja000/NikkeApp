importScripts("./sw-assets.js");

const SCOPE = self.registration.scope;
const SHELL_PREFIX = "nikke-compass-shell-";
const SHELL_CACHE = SHELL_PREFIX + self.NIKKE_BUILD.version;
const PUBLIC_CACHE = "nikke-compass-public-v1";
const API_ORIGIN = "https://nikke-api.pages.dev";
const INDEX = new URL("index.html", SCOPE).href;
const APP_SHELL = [
  "./", "index.html", "manifest.webmanifest", "icon.svg", "apple-touch-icon.png",
  "icon-192.png", "icon-512.png", "icon-maskable-512.png",
  ...self.NIKKE_BUILD.assets,
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await cache.addAll(APP_SHELL.map((file) => new Request(new URL(file, SCOPE), { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key !== SHELL_CACHE && (key.startsWith(SHELL_PREFIX) || /^nikke-compass-v\d+$/.test(key)))
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

function withHeader(response, key, value) {
  const headers = new Headers(response.headers);
  headers.set(key, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function publicData(request, catalog) {
  const cache = await caches.open(PUBLIC_CACHE).catch(() => null);
  const fallback = async () => {
    if (request.cache === "reload" || !cache) return undefined;
    const cached = await cache.match(request);
    return cached && catalog ? withHeader(cached, "X-Nikke-From-Cache", "1") : cached;
  };

  let response;
  try {
    response = await fetch(request);
  } catch (error) {
    const cached = await fallback();
    if (cached) return cached;
    throw error;
  }
  if (!response.ok) return await fallback() || response;

  if (catalog) {
    const json = await response.clone().json().catch(() => null);
    if (!Array.isArray(json?.characters) || json.characters.length === 0) return response;
    response = withHeader(response, "X-Nikke-Catalog-Fetched-At", new Date().toISOString());
  }
  await cache?.put(request, response.clone()).catch(() => {});
  return response;
}

async function appFile(request) {
  const cache = await caches.open(SHELL_CACHE);
  if (request.mode !== "navigate") return await cache.match(request) || fetch(request);
  const response = await fetch(request).catch(() => undefined);
  if (response?.ok) return response;
  return await cache.match(INDEX) || response || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // 公開マスターだけを保存し、ユーザープロフィールの応答はキャッシュしない。
  if (url.origin === API_ORIGIN && url.pathname.startsWith("/api/") && !/^\/api\/user(?:\/|$)/.test(url.pathname)) {
    event.respondWith(publicData(request, url.pathname === "/api/nikkes"));
  } else if (url.href.startsWith(SCOPE)) {
    event.respondWith(appFile(request));
  }
});
