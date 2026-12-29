import { test, expect } from '@playwright/test';
import { login, mockApi } from './helpers';

// 구글 스크립트는 막혀 있으므로, 보내려고 쌓아 둔 dataLayer를 확인합니다.
const pageViews = (page) =>
  page.evaluate(() =>
    (window.dataLayer ?? [])
      .map((entry) => Array.from(entry))
      .filter(([command, name]) => command === 'event' && name === 'page_view')
      .map(([, , params]) => [params.page_title, params.page_location.replace(window.location.origin, '')])
  );

test('화면을 옮길 때마다 ID 없이 조회를 기록하고, 바로 지나가는 화면은 세지 않는다', async ({ page }) => {
  await mockApi(page);
  await login(page);
  await page.goto('/');
  await expect(page).toHaveURL(/#\/teams$/);
  await expect.poll(() => pageViews(page)).toEqual([['홈', '/teams']]);

  await page.locator('a[href="#/teams/1"]').click();
  await expect.poll(() => pageViews(page)).toEqual([['홈', '/teams'], ['팀', '/teams/:teamId']]);
});

test('로그인 인가 코드가 담긴 이전 주소는 보내지 않는다', async ({ page, baseURL }) => {
  await mockApi(page);
  await login(page);
  await page.goto('/#/teams', { referer: `${baseURL}/kakao-redirect.html?code=secret-code` });
  await expect.poll(() => pageViews(page)).toHaveLength(1);

  expect(await page.evaluate(() => document.referrer)).toContain('secret-code');
  const sent = await page.evaluate(() => JSON.stringify(window.dataLayer.map((entry) => Array.from(entry))));
  expect(sent).not.toContain('secret-code');
});

test('통계를 쓸 수 없어도 앱은 그대로 동작한다', async ({ page }) => {
  await mockApi(page);
  await login(page);
  await page.route(/firebaseAnalytics.*\.js/, (route) => route.abort());
  const errors = [];
  page.on('pageerror', (error) => errors.push(error));
  const blocked = page.waitForEvent('requestfailed', (request) => request.url().includes('firebaseAnalytics'));
  await page.goto('/#/teams');
  await blocked;
  await page.locator('a[href="#/teams/1"]').click();
  await expect(page).toHaveURL(/#\/teams\/1$/);
  expect(errors).toEqual([]);
});
