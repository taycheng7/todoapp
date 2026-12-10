// Service worker: cache-first app shell for the To-Do Tracker.
// Bump CACHE on ANY change to index.html, manifest.json, or icon.svg.
// Otherwise cache-first keeps serving the old copy.
const CACHE = "todos-shell-v4";
const SHELL = ["./", "./index.html", "./manifest.json", "./icon.svg"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
});

// Delete the caches of earlier versions of the app shell.
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys
        .filter(key => key.startsWith("todos-shell-") && key !== CACHE)
        .map(key => caches.delete(key))
    ))
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  // Cross-origin requests are not handled here; the browser fetches them as usual.
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(serveFromCache(request));
});

async function serveFromCache(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.status === 200 && response.type === "basic") {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (err) {
    // Offline: a page navigation gets the cached app shell.
    if (request.mode === "navigate") {
      const shell = await cache.match("./index.html");
      if (shell) return shell;
    }
    throw err;
  }
}
