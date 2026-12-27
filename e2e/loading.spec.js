import { test, expect } from '@playwright/test';
import { SAVED_FORMATION, button, icons, login, mockApi } from './helpers';

// 해당 요청을 붙잡아 두고, 돌려준 함수를 부르면 응답합니다.
const hold = async (page, url) => {
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route(url, async (route) => {
    await held;
    await route.fallback();
  });
  return release;
};

const TEAMS = /\/api\/teams\?/;

test.beforeEach(async ({ page }) => {
  await login(page);
  await mockApi(page);
});

test('팀 화면: 팀 이름, 라인업 순서로 자리를 채운다', async ({ page }) => {
  const releaseTeams = await hold(page, TEAMS);
  const releaseList = await hold(page, '**/api/formation/page?*');
  const loading = page.getByLabel('라인업 목록 로딩 중');

  await page.goto('/#/teams/1');
  await expect(loading).toBeVisible();
  await expect(page.getByRole('heading')).toHaveCount(0);
  const before = await loading.boundingBox();

  releaseTeams();
  await expect(page.getByRole('heading', { name: 'FC테스트' })).toBeVisible();
  await expect(loading).toBeVisible();
  expect(await loading.boundingBox()).toEqual(before); // 팀 이름이 들어와도 밀리지 않습니다.

  releaseList();
  await expect(page.getByRole('heading', { name: '라인업 1' })).toBeVisible();
  await expect(loading).toBeHidden();
});

test('선수 관리: 불러오기 전에는 필터에 0을 보여주지 않는다', async ({ page }) => {
  const releaseTeams = await hold(page, TEAMS);
  const releasePlayers = await hold(page, '**/api/teams/1/players');
  const loading = page.getByLabel('선수 목록 로딩 중');

  await page.goto('/#/teams/1/players');
  await expect(loading).toBeVisible();
  await expect(page.getByText('선수 관리')).toBeVisible();
  const before = await loading.boundingBox();

  releaseTeams();
  await expect(button(page, '추가')).toBeVisible();
  await expect(loading).toBeVisible();
  expect(await loading.boundingBox()).toEqual(before);
  await expect(button(page, '전체 0')).toHaveCount(0);

  releasePlayers();
  await expect(button(page, '전체 11')).toBeVisible();
  await expect(loading).toBeHidden();
});

test('선수 관리: 불러오지 못하면 필터 자리만 남긴다', async ({ page }) => {
  await page.route('**/api/teams/1/players', (route) => route.fulfill({ status: 500, json: {} }));
  await page.goto('/#/teams/1/players');
  await expect(button(page, '다시 시도')).toBeVisible();
  await expect(button(page, '전체 0')).toHaveCount(0);
});

for (const height of [900, 620]) {
  test(`저장된 라인업을 여는 동안 새 라인업으로 보이지 않고, 빈 자리가 저장된 자리로 움직인다 (높이 ${height})`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height });
    const [striker, others] = [SAVED_FORMATION.placements[9], SAVED_FORMATION.placements.filter((_, i) => i !== 9)];
    const placements = [...others.slice(0, 9), { ...striker, coordX: 300, coordY: 200 }, ...others.slice(9)];
    await page.route('**/api/formation/7', (route) => route.fulfill({ json: { ...SAVED_FORMATION, placements } }));
    const releases = [await hold(page, TEAMS), await hold(page, '**/api/teams/1/players'), await hold(page, '**/api/formation/7')];
    const loading = page.getByText('라인업을 불러오는 중이에요').filter({ visible: true });
    const waitingIcons = page.locator('[inert] [data-player-icon]').filter({ visible: true });

    await page.goto('/#/teams/1/formation/7');
    for (const release of releases) {
      await expect(loading).toBeVisible();
      await expect(page.getByText('새 라인업')).toHaveCount(0);
      await expect(waitingIcons).toHaveCount(11);
      await expect(page.locator('[inert]').getByRole('button', { name: '포메이션 저장하기' }).filter({ visible: true })).toHaveCount(1); // 아직 누를 수 없습니다.
      if (release === releases.at(-1)) {
        await expect(page.getByText('FC테스트')).toBeVisible(); // 팀 정보를 받아 포메이션 화면이 뜬 뒤입니다.
        // 불러온 뒤에도 같은 요소여야 새 자리로 움직이는 것이 보입니다.
        await waitingIcons.nth(9).evaluate((icon) => {
          window.slot = icon.parentElement;
          window.slot.addEventListener('transitionrun', () => (window.hasMoved = true));
        });
      }
      release();
    }
    await expect(page.getByText('저장된 전술')).toBeVisible();
    await expect(icons(page)).toHaveCount(11);
    await expect.poll(() => page.evaluate(() => window.slot.isConnected && window.hasMoved)).toBe(true);
    await expect(loading).toHaveCount(0);
    await expect(page.locator('[inert]')).toHaveCount(0);
  });
}
