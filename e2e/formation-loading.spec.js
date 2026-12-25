import { test, expect } from '@playwright/test';
import { button, icons, login, mockApi, openFormation } from './helpers';

const FORMATION_FILE = /\/assets\/FormationPage-.*\.js$/;

test('로그인 화면에서는 포메이션 파일을 받지 않는다', async ({ page }) => {
  await mockApi(page);
  const files = [];
  page.on('request', (request) => files.push(request.url()));
  await page.goto('/');
  await expect(page.getByRole('link', { name: '로그인 없이 둘러보기' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(files.filter((url) => FORMATION_FILE.test(url))).toEqual([]);
});

test.describe('로그인 후', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
    await mockApi(page);
  });

  test('팀 목록에서 포메이션 파일을 미리 받는다', async ({ page }) => {
    const preloaded = page.waitForResponse(FORMATION_FILE);
    await page.goto('/#/teams');
    expect((await preloaded).ok()).toBe(true);
  });

  test('새 배포로 이전 파일이 사라졌으면 한 번 새로고침해서 연다', async ({ page }) => {
    // 새로고침 전에는 파일이 없고, 새로고침 후에는 최신 파일을 받는 상황입니다.
    let loads = 0;
    page.on('domcontentloaded', () => loads++);
    await page.route(FORMATION_FILE, (route) =>
      loads < 2 ? route.fulfill({ status: 404, body: '' }) : route.continue()
    );
    await openFormation(page);
    expect(loads).toBe(2);
    await expect(page).toHaveURL(/#\/teams\/1\/formation$/);
  });

  test('계속 실패하면 새로고침을 반복하지 않고 안내한다', async ({ page }) => {
    let loads = 0;
    page.on('domcontentloaded', () => loads++);
    await page.route(FORMATION_FILE, (route) => route.abort());
    await page.goto('/#/teams/1/formation');
    await expect(page.getByText('페이지를 불러오지 못했습니다.')).toBeVisible();
    expect(loads).toBe(2);

    await page.unroute(FORMATION_FILE);
    await button(page, '새로고침').click();
    await expect(icons(page)).toHaveCount(11);
  });
});
