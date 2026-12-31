import { test, expect } from '@playwright/test';
import { button, icons, login, mockApi } from './helpers';

// 'test' 토큰은 만료된 것으로 처리하고, 재발급된 토큰만 통과시킵니다.
const expireToken = async (page, { refreshReply } = {}) => {
  const refreshes = [];
  await page.route((url) => url.pathname.startsWith('/api/'), async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fallback();
    if (new URL(request.url()).pathname === '/api/auth/refresh') {
      refreshes.push(request.postDataJSON().refreshToken);
      return refreshReply
        ? refreshReply(route)
        : route.fulfill({ json: { accessToken: 'new', refreshToken: 'new-refresh' } });
    }
    return request.headers().authorization === 'Bearer new'
      ? route.fallback()
      : route.fulfill({ status: 401, json: {} });
  });
  return refreshes;
};

test.beforeEach(async ({ page }) => {
  await login(page);
  await mockApi(page);
});

test('토큰이 만료되면 한 번만 재발급하고 하던 요청을 이어간다', async ({ page }) => {
  const refreshes = await expireToken(page);
  await page.goto('/#/teams/1/formation');
  await expect(icons(page)).toHaveCount(11);
  await icons(page).first().click();
  await expect(page.getByText('선수1', { exact: true }).first()).toBeVisible();
  expect(refreshes).toEqual(['test']);
  expect(await page.evaluate(() => localStorage.getItem('accessToken'))).toBe('new');
});

test('재발급에 실패하면 로그인 화면으로 보낸다', async ({ page }) => {
  await expireToken(page, { refreshReply: (route) => route.fulfill({ status: 401, json: {} }) });
  await page.goto('/#/teams');
  await expect(page.getByRole('link', { name: '로그인 없이 둘러보기' })).toBeVisible();
  await expect(page.getByText('세션이 만료되어 자동으로 로그아웃되었습니다.')).toBeVisible();
  await expect(page.getByText('팀 목록을 불러오지 못했')).toBeHidden(); // 안내는 하나만 보여줍니다.
});

for (const { name, refreshReply } of [
  { name: '서버 오류', refreshReply: (route) => route.fulfill({ status: 503, json: {} }) },
  { name: '네트워크 끊김', refreshReply: (route) => route.abort() },
]) {
  test(`${name}(으)로 재발급하지 못하면 로그인을 유지하고 다음에 다시 시도한다`, async ({ page }) => {
    let isDown = true;
    await expireToken(page, {
      refreshReply: (route) =>
        isDown ? refreshReply(route) : route.fulfill({ json: { accessToken: 'new', refreshToken: 'new-refresh' } }),
    });
    await page.goto('/#/teams');
    await expect(page.getByText('팀 목록을 불러오지 못했어요')).toBeVisible();
    await expect(page).toHaveURL(/#\/teams$/);
    expect(await page.evaluate(() => localStorage.getItem('refreshToken'))).toBe('test');

    isDown = false;
    await button(page, '다시 시도').click();
    await expect(page.getByRole('link', { name: /FC테스트/ })).toBeVisible();
  });
}

test('두 탭의 토큰이 동시에 만료돼도 한 번만 재발급하고 모두 로그인을 유지한다', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL,
    serviceWorkers: 'block',
    storageState: {
      cookies: [],
      origins: [
        {
          origin: baseURL,
          localStorage: Object.entries({ accessToken: 'test', refreshToken: 'test', userName: '테스터' }).map(
            ([name, value]) => ({ name, value })
          ),
        },
      ],
    },
  });
  const tabs = [await context.newPage(), await context.newPage()];

  // 서버처럼 이미 쓴 재발급 토큰은 거부합니다. 두 탭의 요청이 겹치도록 잠시 기다렸다가 응답합니다.
  let validToken = 'test';
  const refreshReply = async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    if (route.request().postDataJSON().refreshToken !== validToken) return route.fulfill({ status: 401, json: {} });
    validToken = 'new-refresh';
    return route.fulfill({ json: { accessToken: 'new', refreshToken: validToken } });
  };
  const refreshes = [];
  for (const tab of tabs) {
    await mockApi(tab);
    refreshes.push(await expireToken(tab, { refreshReply }));
  }

  await Promise.all(tabs.map((tab) => tab.goto('/#/teams')));
  for (const tab of tabs) await expect(tab.getByRole('link', { name: /FC테스트/ })).toBeVisible();
  expect(refreshes.flat()).toEqual(['test']);
  await context.close();
});
