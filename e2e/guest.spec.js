import { test, expect } from '@playwright/test';
import { button, login, mockApi } from './helpers';

let calls;

const browse = async (page) => {
  await page.goto('/');
  await page.getByRole('link', { name: '로그인 없이 둘러보기' }).click();
};

const expectStart = async (page) => {
  await expect(button(page, '카카오로 시작하기')).toBeVisible();
  await expect(page).toHaveURL(/#\/$/);
};

test.beforeEach(async ({ page }) => {
  calls = await mockApi(page);
});

test('둘러보기를 누르면 로그인 전 홈이 나오고, 로그인하러 돌아갈 수 있다', async ({ page }) => {
  await browse(page);
  await expect(page.getByRole('heading', { name: '이번 주 경기,' })).toBeVisible();
  await expect(page.getByText('vs 강남 유나이티드')).toBeVisible();
  await expect(page.getByText('D-1', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /라인업/ })).toHaveCount(0); // 예시는 누를 수 없습니다.

  // 새로고침해도 둘러보던 화면이 유지됩니다.
  await page.reload();
  await expect(page.getByRole('heading', { name: '이번 주 경기,' })).toBeVisible();

  await page.getByRole('link', { name: '로그인하고 시작하기' }).click();
  await expectStart(page);
  expect(calls).toEqual([]);
});

test('로그인 전 내 정보에는 로그인 버튼과 정보만 있다', async ({ page }) => {
  await browse(page);
  await page.locator('footer').getByRole('link', { name: '내 정보' }).click();
  await expect(page.getByText('로그인해 주세요')).toBeVisible();
  await expect(page.getByRole('link', { name: '개인정보처리방침' })).toBeVisible();
  await expect(button(page, '로그아웃')).toBeHidden();
  await expect(button(page, '계정 탈퇴')).toBeHidden();

  await page.getByRole('link', { name: '로그인', exact: true }).click();
  await expectStart(page);
  expect(calls).toEqual([]);
});

for (const path of ['/teams/1', '/teams/1/players', '/teams/1/formation', '/unknown']) {
  test(`로그인이 필요한 주소는 첫 화면으로 보낸다 (${path})`, async ({ page }) => {
    await page.goto(`/#${path}`);
    await expectStart(page);
    expect(calls).toEqual([]);
  });
}

test('로그인했으면 첫 화면 대신 내 팀이 나온다', async ({ page }) => {
  await login(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '내 팀' })).toBeVisible();
  await expect(page.getByText('로그인하고 시작하기')).toBeHidden();
});

for (const height of [553, 667, 844]) {
  test(`첫 화면의 버튼이 스크롤 없이 보인다 (375x${height})`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height });
    await page.goto('/');
    await expect(button(page, '카카오로 시작하기')).toBeInViewport({ ratio: 1 });
    await expect(button(page, '구글로 시작하기')).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('link', { name: '로그인 없이 둘러보기' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('link', { name: '개인정보처리방침' })).toBeInViewport({ ratio: 1 });
  });
}

test('첫 화면에서 개인정보처리방침을 열고 뒤로가기로 돌아온다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: '개인정보처리방침' }).click();
  await expect(page).toHaveURL(/\/privacy\.html$/);
  await expect(page.getByRole('heading', { name: '개인정보처리방침', exact: true })).toBeVisible();

  await page.goBack();
  await expect(button(page, '카카오로 시작하기')).toBeVisible();
});
