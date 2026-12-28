import { test, expect } from '@playwright/test';
import { button, login, mockApi } from './helpers';

// 카카오에서 돌아온 상태
const setKakaoCode = (page) =>
  page.addInitScript(() => {
    localStorage.setItem('kakao-request', JSON.stringify({ state: 'state' }));
    localStorage.setItem('kakao-result', 'code=code&state=state');
  });

test('앱 파일을 받는 동안 로고가 있는 첫 화면이 보이고, 준비되면 사라진다', async ({ page }) => {
  await login(page);
  await mockApi(page);
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route('**/assets/index-*.js', async (route) => {
    await held;
    await route.continue();
  });

  await page.goto('/#/teams', { waitUntil: 'commit' });
  await expect(page.locator('.splash')).toHaveText('squad builder');
  await expect(page.locator('.splash')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await expect.poll(() => page.locator('.splash img').evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);

  release();
  await expect(page.getByRole('heading', { name: '내 팀' })).toBeVisible();
  await expect(page.locator('.splash')).toHaveCount(0);
});

test('카카오 로그인을 처리하는 동안 첫 화면을 이어서 보여주고, 끝나면 홈으로 간다', async ({ page }) => {
  await mockApi(page);
  await setKakaoCode(page);
  let release;
  const held = new Promise((resolve) => (release = resolve));
  let tokenRequests = 0;
  await page.route('https://kauth.kakao.com/**', async (route) => {
    tokenRequests += 1;
    await held;
    await route.fulfill({ json: { access_token: 'kakao' }, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.route('**/auth/social-login', (route) =>
    route.fulfill({ json: { accessToken: 'a', refreshToken: 'r', userId: 1, username: '테스터', email: null } })
  );

  await page.goto('/#/kakao/callback');
  await expect(page.locator('.splash')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: '카카오 로그인 중이에요' })).toBeVisible();
  await expect(button(page, '뒤로 가기')).toHaveCount(0);

  release();
  await expect(page).toHaveURL(/#\/teams$/);
  await expect(page.getByRole('heading', { name: '내 팀' })).toBeVisible();
  expect(tokenRequests).toBe(1);
});

test('카카오 로그인에 실패하면 이유를 보여주고 로그인 화면으로 돌아간다', async ({ page }) => {
  await mockApi(page);
  await setKakaoCode(page);
  await page.goto('/#/kakao/callback');

  await expect(page.getByRole('heading', { name: '로그인하지 못했어요' })).toBeVisible();
  await expect(page.getByText('네트워크 연결을 확인해주세요')).toBeVisible();
  await button(page, '로그인 화면으로 돌아가기').click();
  await expect(page.getByRole('link', { name: '로그인 없이 둘러보기' })).toBeVisible();
});

test('인가 코드 없이 로그인 처리 화면을 열면 로딩에 갇히지 않고 로그인 화면으로 간다', async ({ page }) => {
  await mockApi(page);
  await page.goto('/#/kakao/callback');
  await expect(page.getByRole('link', { name: '로그인 없이 둘러보기' })).toBeVisible();
});
