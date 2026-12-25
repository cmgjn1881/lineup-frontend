import { test, expect } from '@playwright/test';
import { SAVED_FORMATION, button, fillQuarter, icons, login, mockApi, openFormation, quarterTab } from './helpers';

// 저장된 전술의 경기 일시는 한국 시각 2026.12.20 (일) 08:00입니다.
test.use({ timezoneId: 'Asia/Seoul' });

const setNow = (page, time) => page.clock.setFixedTime(new Date(time));

let calls;

test.beforeEach(async ({ page }) => {
  await setNow(page, '2026-12-19T12:00:00+09:00');
  calls = await mockApi(page);
  await login(page);
});

test.describe('홈', () => {
  test('하단 메뉴는 홈과 내 정보뿐이다', async ({ page }) => {
    await page.goto('/#/teams');
    await expect(page.locator('footer').getByRole('link')).toHaveText(['홈', '내 정보']);
  });

  test('다가오는 경기를 보여주고, 누르면 그 포메이션을 연다', async ({ page }) => {
    await page.goto('/#/teams');
    await expect(page.getByText('D-1', { exact: true })).toBeVisible();
    await expect(page.getByText('12월 20일 (일) 오전 8:00')).toBeVisible();
    await expect(page.getByText('탄천 풋살장 · FC테스트')).toBeVisible();
    await expect(page.getByText('1/4쿼터')).toBeVisible();

    await page.getByRole('link', { name: '라인업 이어서 짜기' }).click();
    await expect(page).toHaveURL(/#\/teams\/1\/formation\/7$/);
    await expect(icons(page).nth(6)).toContainText('선수7');
  });

  test('경기 중에는 남아 있고, 끝나면 사라진다', async ({ page }) => {
    await setNow(page, '2026-12-20T10:00:00+09:00');
    await page.goto('/#/teams');
    await expect(page.getByText('D-DAY', { exact: true })).toBeVisible();

    await setNow(page, '2026-12-20T12:00:00+09:00');
    await page.reload();
    await expect(page.getByText(/^라인업 1 · /)).toBeVisible();
    await expect(page.getByText('다가오는 경기')).toBeHidden();
  });
});

test.describe('팀 화면', () => {
  test.beforeEach(({ page }) => page.goto('/#/teams/1'));

  test('썸네일을 누르면 그 포메이션이 열리고, 새로고침해도 그대로다', async ({ page }) => {
    await expect(page.getByText('선수 11명')).toBeVisible();
    const card = page.getByRole('link', { name: /저장된 전술/ });
    await expect(card.locator('svg text')).toHaveCount(11);
    await card.click();
    await expect(page).toHaveURL(/#\/teams\/1\/formation\/7$/);
    await expect(page.locator('header')).toContainText('FC테스트 vs 강남 유나이티드저장된 전술');
    await expect(icons(page).nth(6)).toContainText('선수7');

    await page.reload();
    await expect(icons(page).nth(6)).toContainText('선수7');
    // 고치지 않았으면 경고 없이 돌아갑니다.
    await button(page, '뒤로 가기').click();
    await expect(page).toHaveURL(/#\/teams\/1$/);
  });

  test('카드에 상대 팀과 경기 날짜만, 있는 것만 보여준다', async ({ page }) => {
    const { opponent, matchAt, ...plain } = SAVED_FORMATION;
    const formations = [
      { ...plain, name: '둘 다', opponent, matchAt },
      { ...plain, name: '상대만', opponent },
      { ...plain, name: '날짜만', matchAt },
      { ...plain, name: '없음' },
    ].map((formation, index) => ({ ...formation, formationId: 11 + index }));
    await mockApi(page, { formations });
    await page.reload();

    const info = (name) => page.getByRole('link').filter({ hasText: name }).locator('p').last();
    await expect(info('둘 다')).toHaveText('vs 강남 유나이티드 · 12.20');
    await expect(info('상대만')).toHaveText('vs 강남 유나이티드');
    await expect(info('날짜만')).toHaveText('12.20');
    await expect(info('없음')).toHaveText('');
  });

  test('선수 관리를 누르면 선수 화면으로 간다', async ({ page }) => {
    await page.getByRole('link', { name: '선수 관리' }).click();
    await expect(page).toHaveURL(/#\/teams\/1\/players$/);
    await expect(button(page, '전체 11')).toBeVisible();
  });

  test('편집에서 라인업을 삭제한다', async ({ page }) => {
    await button(page, '편집').click();
    await button(page, '저장된 전술 삭제').click();
    await expect(page.getByText('포메이션 "저장된 전술"을(를) 정말로 삭제하시겠습니까?')).toBeVisible();
    expect(calls).not.toContain('DELETE /api/formation/7');
    await button(page, '삭제').click();
    await expect(page.getByText('아직 라인업이 없어요.')).toBeVisible();
    expect(calls).toContain('DELETE /api/formation/7');
  });

  test('하단 메뉴가 없고, 홈으로 돌아가면 다시 나온다', async ({ page }) => {
    await expect(page.getByRole('link', { name: '새 라인업' })).toBeVisible();
    await expect(page.locator('footer')).toBeHidden();
    await button(page, '뒤로 가기').click();
    await expect(page.locator('footer')).toBeVisible();
    await page.goto('/#/teams/1/players');
    await expect(page.locator('footer')).toBeVisible();
  });
});

test.describe('포메이션 주소', () => {
  test('없는 포메이션이면 알리고 팀 화면으로 보낸다', async ({ page }) => {
    await page.route('**/api/formation/999', (route) => route.fulfill({ status: 404, json: {} }));
    await page.goto('/#/teams/1/formation/999');
    await expect(page.getByText('포메이션을 불러오는 데 실패했습니다.')).toBeVisible();
    await expect(page).toHaveURL(/#\/teams\/1$/);
  });

  test('새로 저장하면 새로고침해도 저장한 포메이션이 열린다', async ({ page }) => {
    await openFormation(page);
    await fillQuarter(page);
    await button(page, '포메이션 저장하기').click();
    await page.getByPlaceholder('예: 공격형 4-3-3').fill('새 전술');
    await button(page, '저장').click();
    await expect(page).toHaveURL(/#\/teams\/1\/formation\/\d+$/);
    await expect(page.locator('header')).toContainText('새 전술');

    await page.reload();
    await expect(page.locator('header')).toContainText('새 전술');
    await expect(quarterTab(page, 1)).toContainText('11명');
  });

  test('새 탭에서 바로 연 화면도 뒤로 가기로 팀 화면에 간다', async ({ page }) => {
    await page.goto('/#/teams/1/formation/7');
    await expect(icons(page).nth(6)).toContainText('선수7');
    await button(page, '뒤로 가기').click();
    await expect(page).toHaveURL(/#\/teams\/1$/);
  });
});
