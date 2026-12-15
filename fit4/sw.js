// 맞춤 헬스 코치 서비스 워커: 앱 화면만 캐시 (기록 API는 절대 캐시하지 않음)
// 서버(/)와 GitHub Pages 하위 경로(/저장소/fit4/) 모두에서 동작하도록 경로를 서비스 워커 위치 기준으로 계산한다.
const C = 'fit4-v4';
const BASE = new URL('./', self.registration.scope).pathname;
const SHELL = ['./', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'fonts/black-han-sans.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fit4-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith(BASE + 'api/') || u.pathname.startsWith('/api/')) return;
  const page = e.request.mode === 'navigate' || u.pathname === BASE || u.pathname === BASE + 'index.html';
  // 화면은 네트워크 우선 (새 버전 바로 반영), 오프라인이면 캐시. 앱 화면은 항상 BASE 하나로 저장한다.
  e.respondWith(fetch(e.request).then(r => {
    // 캐시 저장이 끝날 때까지 서비스 워커가 종료되지 않게 waitUntil로 묶는다
    if (r.ok && r.type === 'basic') { const cp = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(page ? BASE : e.request, cp)).catch(() => {})); }
    return r;
  }).catch(() => caches.match(page ? BASE : e.request, { ignoreSearch: true }).then(m => m || (page ? caches.match(BASE) : undefined))
    .then(m => m || new Response('오프라인이에요. 연결되면 다시 시도해 주세요.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))));
});
