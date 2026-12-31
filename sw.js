// https で開いたときだけ動く。初回に全部しまい、以後はオフラインで遊べる。
const C = 'shobosha-v7';
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(C);
  await c.addAll(['./', 'index.html', 'style.css', 'manifest.json', 'icon-180.png', 'icon-512.png', 'js/sound.js?v=7', 'js/draw.js?v=7', 'js/cake.js?v=7', 'js/trash.js?v=7', 'js/mail.js?v=7', 'js/snow.js?v=7', 'js/story.js?v=7', 'js/parent.js?v=7', 'tools/lines.tsv']);
  // 音声ファイルがある場合だけ、それもしまう(公開版にはない)
  if ((await fetch('audio/hello.m4a')).ok) { const ids = (await (await c.match('tools/lines.tsv')).text()).split('\n').map(l => l.split('\t')[0]).filter(Boolean); await Promise.all(ids.map(i => c.add(`audio/${i}.m4a`).catch(() => {}))); }
  self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('shobosha-') && k !== C) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => { const c = await caches.open(C); try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; } catch (x) { return (await c.match(e.request)) || (await c.match(e.request, { ignoreSearch: true })) || Response.error(); } })()); });
