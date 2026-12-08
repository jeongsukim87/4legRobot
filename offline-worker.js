const root = new URL(self.registration.scope);
const STORE = 'robot-studio-offline-v1:' + root.pathname;
const page = new URL('index.html', root);
const modules = ['microbit-connection.js', 'robot_link.js'];

let refresh;
function prepareOffline() {
  if (refresh) return refresh;
  refresh = (async () => {
    const html = await fetch(page, { cache: 'reload' });
    if (!html.ok) throw new Error('Studio page unavailable');
    const source = (await html.clone().text()).replace(/<!--[\s\S]*?-->/g, '');
    const scripts = [...source.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(match => match[1]);
    const map = source.match(/<script\b[^>]*\btype=["']importmap["'][^>]*>([\s\S]*?)<\/script>/i);
    const imports = map ? Object.values(JSON.parse(map[1]).imports ?? {}) : [];
    if (!scripts.length) throw new Error('Studio scripts unavailable');
    const urls = [...new Set([...scripts, ...modules, ...imports].map(path => new URL(path, root).href))]
      .filter(url => url.startsWith(root.href));
    const cache = await caches.open(STORE);
    const present = await Promise.all(urls.map(url => cache.match(url)));
    const missing = urls.filter((url, i) => !present[i]);
    // Keep the previous page available until the entire new release can open.
    if (missing.length) await cache.addAll(missing.map(url => new Request(url, { cache: 'reload' })));
    await cache.put(page, html.clone());
    return html;
  })().finally(() => { refresh = null; });
  return refresh;
}

self.addEventListener('install', event => event.waitUntil(prepareOffline().then(() => self.skipWaiting())));

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const previous = (await caches.keys()).filter(name => name !== STORE && name.startsWith('robot-studio-offline-') && name.endsWith(':' + root.pathname));
    await Promise.all(previous.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data !== 'prepareOffline' || !event.ports[0]) return;
  event.waitUntil(prepareOffline().then(
    () => event.ports[0].postMessage(true),
    () => event.ports[0].postMessage(false)
  ));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(root.href)) return;
  if (request.mode === 'navigate' && (url.pathname === root.pathname || url.pathname === page.pathname)) {
    event.respondWith((async () => {
      try {
        return (await prepareOffline()).clone();
      } catch (_) {
        return await caches.match(page, { cacheName: STORE }) || Response.error();
      }
    })());
    return;
  }
  if (request.destination !== 'script') return;
  event.respondWith((async () => {
    const cache = await caches.open(STORE);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const online = await fetch(request);
      if (online.ok) return online;
      if (!modules.some(path => new URL(path, root).pathname === url.pathname)) return online;
    } catch (_) {
      // An old open tab may still request the unversioned module alias.
    }
    if (modules.some(path => new URL(path, root).pathname === url.pathname)) {
      const module = await cache.match(new URL(url.pathname, root));
      if (module) return module;
    }
    return Response.error();
  })());
});
