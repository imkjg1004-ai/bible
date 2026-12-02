/* 한빛성경 서비스 워커 — 새로 배포하면 다음에 열 때 자동으로 새 화면 */
const CACHE = 'hanbit-pwa-v1.58';
const FILES = ['./', './index.html', './manifest.json',
               './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  // 파일 하나가 없어도(404) 설치가 실패하지 않게 — 있는 것만 캐시에 담는다
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(FILES.map(f => c.add(new Request(f)).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;   // 외부(교회 소식 등)는 그대로
  const isPage = e.request.mode === 'navigate' || url.pathname.endsWith('/')
              || url.pathname.endsWith('index.html');

  if (isPage) {
    // ② 앱 화면은 '인터넷 먼저' — 새로 올린 판이 바로 보인다
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put('./index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html').then(hit => hit || caches.match('./')))
    );
    return;
  }
  // 그림·글꼴 등은 '캐시 먼저' (빠르고 오프라인에서도 됨)
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
