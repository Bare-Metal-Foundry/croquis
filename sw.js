/* Croquis offline worker: lets the page, and the app installed from it, open
   without a connection.
   - The page comes from the network whenever there is one, so a new version
     shows at the next opening and there is no version number to raise here.
     The copy kept from the last visit is used only when the network fails or
     takes longer than PATIENCE.
   - The web fonts are kept too: texts are measured with them, so a drawing
     would look different without them.
   Everything else (hosted drawings, links, docs) goes straight to the network. */
const CACHE = 'croquis-v1';
const PATIENCE = 4000; // ms
const PAGE = new URL('./', self.location).href;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.add(PAGE)));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url), at = url.origin + url.pathname;
  if (e.request.mode === 'navigate' && (at === PAGE || at === PAGE + 'index.html')) e.respondWith(page(e));
  else if (url.hostname === 'fonts.googleapis.com') e.respondWith(font(e, true));
  else if (url.hostname === 'fonts.gstatic.com') e.respondWith(font(e, false));
});

async function page(e) {
  const cache = await caches.open(CACHE);
  const kept = await cache.match(PAGE);
  const fresh = fetch(e.request).then((res) => {
    if (res.ok) e.waitUntil(cache.put(PAGE, res.clone()));
    return res;
  });
  if (!kept) return fresh;
  const late = new Promise((done) => setTimeout(done, PATIENCE, kept));
  // a server error or a redirect to a Wi-Fi login page is no Croquis either
  const good = fresh.then((res) => (res.ok ? res : kept), () => kept);
  e.waitUntil(good);
  return Promise.race([good, late]);
}

/* Font files never change at the same address. Their style sheet can, so it is
   refreshed for the next time; the files it names are kept along with it (the
   page cannot list them: they come from another site's style sheet). All is
   read with CORS, or the cache would hold opaque answers, counted as several
   MB each. */
async function font(e, sheet) {
  const cache = await caches.open(CACHE);
  const kept = await cache.match(e.request.url, { ignoreVary: true });
  if (kept && !sheet) return kept;
  const fresh = keepFont(cache, e.request.url);
  e.waitUntil(fresh.then((res) => (sheet && res.ok ? keepFiles(cache, res.clone()) : null)).catch(() => {}));
  return kept || fresh.then((res) => res.clone());
}
async function keepFont(cache, url) {
  const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
  if (res.ok) await cache.put(url, res.clone());
  return res;
}
async function keepFiles(cache, sheet) {
  const urls = [...(await sheet.text()).matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((m) => m[1]);
  await Promise.all(urls.map(async (url) => (await cache.match(url, { ignoreVary: true })) || keepFont(cache, url)));
}
