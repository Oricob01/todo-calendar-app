// 4분할 헬스 코치 서비스 워커: 앱 화면만 캐시 (기록 API는 절대 캐시하지 않음)
const C = 'fit4-v2';
const SHELL = ['./', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // 화면은 네트워크 우선 (새 버전 바로 반영), 오프라인이면 캐시
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(u.pathname === '/index.html' ? '/' : e.request, cp)); } return r; })
    .catch(() => caches.match(e.request).then(m => m || caches.match('/'))));
});
