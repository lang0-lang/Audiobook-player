// Caches the app itself. Saved audio lives in a separate cache ('ab-files') that is never cleared here.
const SHELL = 'ab-shell-v1';
const PAGES = ['./', './index.html'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(PAGES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('ab-shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Serve the app from cache at once, and refresh the copy in the background.
// Everything else, including remote audio, goes straight to the network.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const isPage = PAGES.some(p => new URL(p, self.location).pathname === url.pathname);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !isPage) return;

  const cached = caches.match(e.request, { ignoreSearch: true });
  const fresh = fetch(e.request).then(async res => {
    if (res.ok) await (await caches.open(SHELL)).put(e.request, res.clone());
    return res;
  });
  e.respondWith(cached.then(r => r || fresh));
  e.waitUntil(fresh.catch(() => {}));
});
