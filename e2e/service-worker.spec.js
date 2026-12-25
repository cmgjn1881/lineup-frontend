import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const DIST = path.resolve('node_modules/.cache/e2e-dist');
const CONTENT_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
};

test.use({ serviceWorkers: 'allow' });

// 배포(version 변경)와 오프라인을 흉내 낼 수 있는 정적 서버
let site;

test.beforeEach(async ({ context }) => {
  site = { version: 'v1', offline: false, requests: [] };
  const server = http.createServer((req, res) => {
    if (site.offline) return req.socket.destroy();

    const { pathname } = new URL(req.url, 'http://localhost');
    site.requests.push(pathname);
    const name = pathname === '/' ? '/index.html' : pathname;
    const file = path.join(DIST, name);

    // 없는 파일에도 HTML을 내려주는 호스팅을 흉내 냅니다.
    if (!file.startsWith(DIST) || !fs.existsSync(file)) {
      res.writeHead(200, { 'content-type': 'text/html' });
      return res.end('<!doctype html>fallback');
    }
    res.writeHead(200, {
      'content-type': CONTENT_TYPES[path.extname(file)] || 'application/octet-stream',
      'cache-control': 'no-cache',
    });
    const body = fs.readFileSync(file);
    res.end(name === '/index.html' ? body.toString().replace(/<title>.*<\/title>/, `<title>${site.version}</title>`) : body);
  });
  await new Promise((resolve) => server.listen(0, 'localhost', resolve));
  site.server = server;
  site.url = `http://localhost:${server.address().port}`;
  await context.route((url) => url.hostname !== 'localhost', (route) => route.abort());
});

test.afterEach(async () => {
  site.server.closeAllConnections();
  await new Promise((resolve) => site.server.close(resolve));
});

const cachedUrls = (page) =>
  page.evaluate(async () => {
    const urls = [];
    for (const name of await caches.keys()) {
      for (const request of await (await caches.open(name)).keys()) urls.push(request.url);
    }
    return urls;
  });

// 서비스 워커가 페이지를 제어하고 빌드 파일까지 캐시한 상태로 만듭니다.
const openWithServiceWorker = async (page) => {
  await page.goto(site.url);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.reload();
  await expect.poll(async () => (await cachedUrls(page)).some((url) => url.endsWith('.js'))).toBe(true);
};

test('배포 후 첫 접속에서 바로 최신 버전을 보여준다', async ({ page }) => {
  await openWithServiceWorker(page);
  site.version = 'v2';
  await page.goto(site.url);
  await expect(page).toHaveTitle('v2');
});

test('빌드 파일은 캐시에서 불러온다', async ({ page }) => {
  await openWithServiceWorker(page);
  site.requests = [];
  await page.reload();
  await expect(page.getByRole('button', { name: '카카오로 시작하기' })).toBeVisible();
  expect(site.requests.filter((name) => /^\/assets\/.*\.js$/.test(name))).toEqual([]);
});

test('오프라인에서도 앱이 열린다', async ({ page }) => {
  await openWithServiceWorker(page);
  site.offline = true;
  await page.reload();
  await expect(page.getByRole('button', { name: '카카오로 시작하기' })).toBeVisible();
});

test('카카오 인가 코드가 든 URL은 캐시에 남기지 않는다', async ({ page }) => {
  await openWithServiceWorker(page);
  await page.goto(`${site.url}/kakao-redirect.html?code=SECRET`);
  await expect(page).toHaveURL(/#\/kakao\/callback$/);
  expect((await cachedUrls(page)).filter((url) => url.includes('SECRET'))).toEqual([]);
});

test('없는 빌드 파일 대신 온 HTML은 캐시하지 않는다', async ({ page }) => {
  await openWithServiceWorker(page);
  await page.evaluate(() => fetch('/assets/missing.js').then((response) => response.text()));
  expect((await cachedUrls(page)).filter((url) => url.includes('missing'))).toEqual([]);
});
