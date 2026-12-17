/* 오프라인 실행: 한 번 열면 파일을 저장해 두고 인터넷 없이도 실행 */
const CACHE = 'enko-adv-v16';
const FILES = ['./', 'index.html', 'style.css', 'maps.js', 'engine.js', 'stages.js', 'game.js', 'teacher.js', 'learn.js', 'config.js', 'auth.js', 'manifest.webmanifest',
  'assets/icons3d.webp', 'assets/enko.png', 'assets/enko_s.png', 'assets/enko_space.png', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-180.png', 'assets/icon-32.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if(e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, {ignoreSearch:true})));
});
