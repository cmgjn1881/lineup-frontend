import { test, expect } from '@playwright/test';
import { button, icons, loadSavedFormation, login, mockApi, openFormation, quarterTab } from './helpers';

const CDM = 6;

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await login(page);
  await openFormation(page);
});

const list = (page) => page.getByRole('region', { name: '배정되지 않은 선수' });
const player = (page, name) => list(page).getByRole('button', { name: new RegExp(`${name} `) });

test('선수를 고르고 자리를 누르면 배정되고 목록에서 빠진다', async ({ page }) => {
  await expect(list(page).getByText('11명')).toBeVisible();
  await player(page, '선수7').click();
  await expect(page.getByText('선수7 선수를 넣을 자리를 눌러주세요')).toBeVisible();

  await icons(page).nth(CDM).click();
  await expect(icons(page).nth(CDM)).toContainText('선수7');
  await expect(list(page).getByText('10명')).toBeVisible();
  await expect(player(page, '선수7')).toBeHidden();
  await expect(quarterTab(page, 1)).toContainText('1명');
});

test('이미 배정된 자리를 누르면 교체되고, 빠진 선수가 목록으로 돌아온다', async ({ page }) => {
  await player(page, '선수7').click();
  await icons(page).nth(CDM).click();
  await player(page, '선수8').click();
  await icons(page).nth(CDM).click();

  await expect(icons(page).nth(CDM)).toContainText('선수8');
  await expect(player(page, '선수7')).toBeVisible();
  await expect(page.getByText('선수 정보')).toBeHidden();
});

test('고른 선수를 다시 누르거나 쿼터를 바꾸면 선택이 풀린다', async ({ page }) => {
  await player(page, '선수7').click();
  await player(page, '선수7').click();
  await expect(player(page, '선수7')).toHaveAttribute('aria-pressed', 'false');

  await player(page, '선수7').click();
  await quarterTab(page, 2).click();
  await expect(player(page, '선수7')).toHaveAttribute('aria-pressed', 'false');
});

test('쿼터마다 배정되지 않은 선수를 따로 보여준다', async ({ page }) => {
  await loadSavedFormation(page);
  await expect(list(page).getByText('모든 선수가 이 쿼터에 배정됐어요.')).toBeVisible();
  await quarterTab(page, 2).click();
  await expect(list(page).getByText('11명')).toBeVisible();
});

test('출전 현황에 선수별 출전 쿼터를 보여준다', async ({ page }) => {
  await player(page, '선수7').click();
  await icons(page).nth(CDM).click();
  await button(page, '출전 현황').click();

  const sheet = page.getByRole('dialog', { name: '출전 현황' });
  const row = sheet.getByRole('listitem').filter({ hasText: '선수7' });
  await expect(row.getByRole('img', { name: '1쿼터 출전' })).toBeVisible();
  await expect(row.getByRole('img', { name: '2쿼터 미출전' })).toBeVisible();
  // 적게 뛴 선수가 위에 오므로 한 쿼터를 뛴 선수7이 마지막입니다.
  await expect(sheet.getByRole('listitem').last()).toContainText('선수7');

  await button(page, '닫기').click();
  await expect(sheet).toBeHidden();
});

test.describe('화면 크기', () => {
  const scrollArea = (page) => page.locator('.overflow-y-auto', { has: icons(page).first() }).last();
  const hiddenHeight = (page) => scrollArea(page).evaluate((el) => el.scrollHeight - el.clientHeight);

  test('일반 휴대폰에서는 경기장 전체가 스크롤 없이 보인다', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => hiddenHeight(page)).toBe(0);
  });

  test('작은 휴대폰에서는 경기장만 스크롤되고 저장 버튼은 계속 보인다', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await expect.poll(() => hiddenHeight(page)).toBeGreaterThan(0);
    await icons(page).first().scrollIntoViewIfNeeded();
    await expect(button(page, '포메이션 저장하기')).toBeInViewport({ ratio: 1 });
  });
});
