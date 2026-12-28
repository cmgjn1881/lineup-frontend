// public/service-worker.js

const CACHE_NAME = 'lineup-cache-v15'; // 💡 버전 번호를 올려줍니다.

const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  '/apple-icon-57x57.png',
  '/apple-icon-60x60.png',
  '/apple-icon-72x72.png',
  '/apple-icon-76x76.png',
  '/apple-icon-114x114.png',
  '/apple-icon-120x120.png',
  '/apple-icon-144x144.png',
  '/apple-icon-152x152.png',
  '/apple-icon-180x180.v2.png',
  '/android-icon-192x192.v2.png',
  '/favicon-32x32.png',
  '/favicon-96x96.png',
  '/favicon-16x16.png',
  '/favicon.ico',
  '/ms-icon-144x144.png',
  '/android-icon-512x512.v2.png',
  '/screenshot-mobile.v2.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Opened cache');
      return cache.addAll(urlsToCache);
    })
  );
  self.skipWaiting();
});

// 💡 [추가] activate 이벤트: 오래된 캐시를 정리합니다.
// 새 서비스 워커가 활성화될 때, 현재 CACHE_NAME과 다른 이름을 가진 이전 캐시들을 모두 삭제합니다.
self.addEventListener('activate', (event) => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((cacheName) => !cacheWhitelist.includes(cacheName))
            .map((cacheName) => {
              console.log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            })
        )
      )
      // 즉시 클라이언트를 제어하도록 합니다.
      .then(() => self.clients.claim())
  );
});

// 정상 응답만 캐시에 저장합니다.
const saveToCache = async (key, response) => {
  if (response.status !== 200) return;
  const copy = response.clone();
  const cache = await caches.open(CACHE_NAME);
  await cache.put(key, copy);
};

// 페이지(HTML): 네트워크 우선. 배포 직후에도 최신 버전을 보여주고, 오프라인일 때만 캐시를 사용합니다.
const handleNavigation = async (event) => {
  try {
    const response = await fetch(event.request);
    event.waitUntil(saveToCache('/index.html', response));
    return response;
  } catch {
    return (await caches.match('/index.html')) || Response.error();
  }
};

// 빌드 파일(/assets/): 캐시 우선. 내용이 바뀌면 파일명(해시)도 바뀌므로 캐시를 그대로 써도 안전합니다.
const handleAsset = async (event) => {
  const cached = await caches.match(event.request);
  if (cached) return cached;

  const response = await fetch(event.request);
  // 없는 파일에 index.html을 대신 내려주는 호스팅이 있어, HTML 응답은 저장하지 않습니다.
  if (!response.headers.get('content-type')?.includes('text/html')) {
    event.waitUntil(saveToCache(event.request, response));
  }
  return response;
};

// 아이콘 등 나머지 정적 파일: 캐시를 먼저 보여주고 뒤에서 갱신합니다.
const handleStatic = async (event) => {
  const cached = await caches.match(event.request);
  const update = fetch(event.request).then((response) => {
    event.waitUntil(saveToCache(event.request, response));
    return response;
  });
  if (!cached) return update;

  event.waitUntil(update.catch(() => {}));
  return cached;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // 외부 요청(API, 카카오 등)과 GET이 아닌 요청은 서비스 워커가 관여하지 않습니다.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // 카카오 인가 코드나 구글 토큰이 URL에 포함되므로 캐시에 남기지 않습니다.
  if (/^\/(kakao|google)-redirect/.test(url.pathname)) return;

  if (request.mode === 'navigate') {
    // 앱 화면(HashRouter)은 '/' 하나뿐입니다. 다른 HTML 파일이 index.html 캐시를 덮어쓰지 않도록 제외합니다.
    if (url.pathname === '/' || url.pathname === '/index.html') {
      event.respondWith(handleNavigation(event));
    }
    return;
  }

  event.respondWith(url.pathname.startsWith('/assets/') ? handleAsset(event) : handleStatic(event));
});
