/* Hraní bez internetu. Soubory se berou ze sítě, aby byla hra vždy aktuální; bez připojení nebo na pomalé síti z uložené kopie. */
'use strict';
const CACHE = 'lany', WAIT = 3000; // ms, než se místo pomalé sítě použije uložená kopie
const FILES = ['./', 'style.css', 'i18n.js', 'art.js', 'cups.js', 'engine.js', 'snakes.js', 'dots.js', 'intro.js', 'extras.js', 'shop.js', 'quests.js', 'iso.js', 'farm.js', 'music.js', 'game.js', 'install.js', 'update.js', 'admin.js',
  'manifest.webmanifest', 'assets/outfit-latin.woff2', 'assets/outfit-latin-ext.woff2', 'assets/tomoxdesign.png', 'icons/icon-192.png', ...[0, 1, 2, 3, 4].map(n => `assets/farm/farm${n}.webp`), 'assets/farm/icons.webp'];
const KNOWN = new Set(FILES.map(f => new URL(f, self.registration.scope).href));

self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(CACHE)).addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url); url.search = url.hash = '';
  const key = url.href.replace(/\/index\.html$/, '/');
  if (e.request.method !== 'GET' || !KNOWN.has(key)) return;
  const net = (async () => {
    const res = await fetch(key, { cache: 'no-cache' });
    if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  })();
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const slow = new Promise(r => setTimeout(r, WAIT));
    const res = await Promise.race([net, slow]).catch(() => null);
    if (res && res.ok) return res;
    return await (await caches.open(CACHE)).match(key) || net;
  })());
});
