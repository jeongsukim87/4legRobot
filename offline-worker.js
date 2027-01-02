const root = new URL(self.registration.scope);
const STORE = 'robot-studio-offline-v1:' + root.pathname;
const page = new URL('index.html', root);
const modules = ['microbit-connection.js', 'robot_link.js', 'mp3-worker.js', 'lamejs/dist/lamejs.js'];
const songs = ['songs/kankan_remix.wav', 'songs/turkish_remix.wav'].map(path => new URL(path, root).href);

function scriptUrls(html) {
  const source = html.replace(/<!--[\s\S]*?-->/g, '');
  const scripts = [...source.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(match => match[1]);
  const map = source.match(/<script\b[^>]*\btype=["']importmap["'][^>]*>([\s\S]*?)<\/script>/i);
  const imports = map ? Object.values(JSON.parse(map[1]).imports ?? {}) : [];
  return scripts.length ? [...new Set([...scripts, ...modules, ...imports].map(path => new URL(path, root).href))]
    .filter(url => url.startsWith(root.href)) : [];
}

let refresh;
function prepareOffline(revalidate = false) {
  if (refresh) return revalidate ? refresh.catch(() => {}).then(() => prepareOffline(true)) : refresh;
  refresh = (async () => {
    const html = await fetch(page, { cache: 'reload' });
    if (!html.ok) throw new Error('Studio page unavailable');
    const source = await html.clone().text();
    const urls = scriptUrls(source);
    if (!urls.length) throw new Error('Studio scripts unavailable');
    const cache = await caches.open(STORE);
    const previous = await cache.match(page);
    const oldSource = previous ? await previous.text() : '';
    const changed = source !== oldSource;
    const present = await Promise.all(urls.map(url => cache.match(url)));
    const updates = urls.filter((url, i) => !present[i] || ((changed || revalidate) && !new URL(url).search));
    // Use the previous complete release if any new dependency fails.
    if (updates.length) await cache.addAll(updates.map(url => new Request(url, { cache: 'reload' })));
    await cache.put(page, html.clone());
    if (changed) {
      const keep = new Set([...urls, ...scriptUrls(oldSource), ...songs, page.href]);
      const entries = await cache.keys();
      await Promise.all(entries.filter(item => !keep.has(item.url)).map(item => cache.delete(item)));
    }
    // 연습 음원은 따로 담아 한 곡이 실패해도 화면과 다른 곡은 남긴다.
    await Promise.allSettled(songs.map(async url => {
      if (!await cache.match(url)) await cache.add(url);
    }));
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
  if (event.data === 'skipWaiting') { event.waitUntil(self.skipWaiting()); return; }
  if (event.data !== 'prepareOffline' || !event.ports[0]) return;
  event.waitUntil(prepareOffline(true).then(
    () => event.ports[0].postMessage(true),
    () => event.ports[0].postMessage(false)
  ));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(root.href)) return;
  if (request.mode === 'navigate' && (url.pathname === root.pathname || url.pathname === page.pathname)) {
    const update = prepareOffline();
    event.waitUntil(update.catch(() => {}));
    event.respondWith((async () => {
      const cached = await caches.match(page, { cacheName: STORE });
      const fresh = update.then(response => response.clone());
      if (!cached) return fresh.catch(() => Response.error());
      // 인터넷이 되면 새 화면, 3초 안에 안 오면 저장해 둔 화면
      const slow = new Promise(resolve => setTimeout(() => resolve(cached), 3000));
      return Promise.race([fresh.catch(() => cached), slow]);
    })());
    return;
  }
  // 연습 음원은 fetch로 통째로 받아 Blob 주소로 재생한다.
  const song = songs.includes(url.href) && ['', 'audio'].includes(request.destination);
  if (!song && !['script', 'worker'].includes(request.destination)) return;      // 워커가 import 하는 파일도 'worker' 로 온다
  event.respondWith((async () => {
    const cache = await caches.open(STORE);
    const cached = await cache.match(request);
    if (cached && song && request.headers.has('Range')) {
      const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range'));
      if (range && (range[1] || range[2])) {
        const blob = await cached.blob(), size = blob.size;
        const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
        const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
        if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
        return new Response(blob.slice(start, end + 1, blob.type), { status: 206, headers: {
          'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Content-Range': 'bytes ' + start + '-' + end + '/' + size
        } });
      }
    }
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
