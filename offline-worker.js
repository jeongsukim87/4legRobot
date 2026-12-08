const root = new URL(self.registration.scope);
const STORE = 'robot-studio-offline-v1:' + root.pathname;
const page = new URL('index.html', root);
const modules = ['microbit-connection.js', 'robot_link.js'];

async function prepareOffline() {
  const html = await fetch(page, { cache: 'reload' });
  if (!html.ok) throw new Error('Studio page unavailable');
  const source = (await html.clone().text()).replace(/<!--[\s\S]*?-->/g, '');
  const scripts = [...source.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(match => match[1]);
  if (!scripts.length) throw new Error('Studio scripts unavailable');
  const urls = [...new Set([...scripts, ...modules].map(path => new URL(path, root).href))]
    .filter(url => url.startsWith(root.href));
  const cache = await caches.open(STORE);
  await cache.addAll(urls.map(url => new Request(url, {cache:'reload'})));
  await cache.put(page, html);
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
        const online = await fetch(request);
        if (online.ok) return online;
        return await caches.match(page, { cacheName: STORE }) || online;
      } catch (error) {
        return await caches.match(page, { cacheName: STORE }) || Response.error();
      }
    })());
    return;
  }
  if (request.destination !== 'script') return;
  event.respondWith((async () => {
    let online;
    try {
      online = await fetch(request);
      if (online.ok) return online;
    } catch (_) {
      // The prepared copy also covers a failed connection.
    }
    const cache = await caches.open(STORE);
    const cached = await cache.match(request);
    if (cached) return cached;
    if (modules.some(path => new URL(path, root).pathname === url.pathname)) {
      const module = await cache.match(new URL(url.pathname, root));
      if (module) return module;
    }
    return online || Response.error();
  })());
});
