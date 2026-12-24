import { test, expect } from '@playwright/test';
import { button, icons, login, mockApi, openFormation } from './helpers';

test.beforeEach(({ page }) => login(page));

test.describe('URL로 바로 열기', () => {
  test('팀 상세', async ({ page }) => {
    await mockApi(page);
    await page.goto('/#/teams/1');
    await expect(page.getByRole('heading', { name: 'FC테스트' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '팀 선수 관리' })).toBeVisible();
  });

  test('선수 관리', async ({ page }) => {
    await mockApi(page);
    await page.goto('/#/teams/2/players');
    await expect(page.getByRole('heading', { name: '다른팀' })).toBeVisible();
    await expect(page.getByText('선수 목록 (11명)')).toBeVisible();
  });

  test('포메이션', async ({ page }) => {
    await mockApi(page);
    await page.goto('/#/teams/1/formation');
    await expect(page.getByRole('heading', { name: 'FC테스트' })).toBeVisible();
    await expect(icons(page)).toHaveCount(11);
  });
});

for (const path of ['', '/players', '/formation']) {
  test(`없는 팀이면 안내하고 목록으로 보낸다 (/teams/999${path})`, async ({ page }) => {
    await mockApi(page);
    await page.goto(`/#/teams/999${path}`);
    await expect(page.getByText('팀을 찾을 수 없습니다.')).toBeVisible();
    await button(page, '팀 목록으로 이동').click();
    await expect(page.getByText('팀 추가하기')).toBeVisible();
  });
}

test('서버 오류면 불러오지 못했다고 안내한다', async ({ page }) => {
  await mockApi(page, { teamsFail: true });
  await page.goto('/#/teams/1');
  await expect(page.getByText('팀 정보를 불러오지 못했습니다.')).toBeVisible();
});

test('목록에서 들어가면 팀 정보를 다시 요청하지 않고, 새로고침해도 열린다', async ({ page }) => {
  const calls = await mockApi(page);
  await openFormation(page);
  expect(calls.filter((call) => call === 'GET /api/teams')).toHaveLength(1);

  await page.reload();
  await expect(icons(page)).toHaveCount(11);
});
