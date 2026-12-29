import { test, expect } from '@playwright/test';
import { button, login, mockApi } from './helpers';

// 로그아웃과 탈퇴는 가짜 응답으로 처리하고, 보낸 요청을 기록합니다.
const mockAuth = async (page) => {
  const requests = [];
  await page.route((url) => /^\/api\/auth\/(logout|withdraw)$/.test(url.pathname), (route) => {
    const request = route.request();
    requests.push({ call: `${request.method()} ${new URL(request.url()).pathname}`, body: request.postDataJSON() });
    return route.fulfill({ status: 200, json: {} });
  });
  return requests;
};

let requests;

test.beforeEach(async ({ page }) => {
  await login(page);
  await mockApi(page);
  requests = await mockAuth(page);
  await page.goto('/#/profile');
});

test('개인정보처리방침을 열고 뒤로가기로 내 정보에 돌아온다', async ({ page }) => {
  await page.getByRole('link', { name: '개인정보처리방침' }).click();
  await expect(page).toHaveURL(/\/privacy\.html$/);

  await page.goBack();
  await expect(page).toHaveURL(/#\/profile$/);
  await expect(page.getByText('테스터', { exact: true })).toBeVisible();
});

test('계정 정보와 개인정보처리방침 링크를 보여준다', async ({ page }) => {
  await expect(page.getByText('테스터', { exact: true })).toBeVisible();
  await expect(page.getByText('카카오 계정으로 로그인')).toBeVisible();
  await expect(page.getByText('tester@example.com')).toBeVisible();
  await expect(page.getByRole('link', { name: '개인정보처리방침' })).toHaveAttribute('href', '/privacy.html');
});

for (const [menu, message] of [
  ['로그아웃', '로그아웃할까요?'],
  ['계정 탈퇴', '더 이상 볼 수 없어요. 탈퇴할까요?'],
]) {
  test(`${menu}: 취소하면 아무 일도 일어나지 않는다`, async ({ page }) => {
    await button(page, menu).click();
    await expect(page.getByText(message)).toBeVisible();
    await button(page, '취소').click();

    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByText('테스터', { exact: true })).toBeVisible();
    expect(requests).toEqual([]);
  });
}

test('로그아웃을 확인하면 로그인 화면으로 간다', async ({ page }) => {
  await button(page, '로그아웃').click();
  await page.getByRole('dialog').getByRole('button', { name: '로그아웃' }).click();

  await expect(page.getByRole('link', { name: '로그인 없이 둘러보기' })).toBeVisible();
  expect(requests.map(({ call }) => call)).toEqual(['POST /api/auth/logout']);
  expect(await page.evaluate(() => localStorage.getItem('accessToken'))).toBeNull();
});

test('탈퇴를 확인하면 비밀번호 없이 탈퇴 요청을 보낸다', async ({ page }) => {
  await button(page, '계정 탈퇴').click();
  await button(page, '탈퇴하기').click();

  // 탈퇴에 성공하면 첫 화면을 새로 엽니다.
  await expect(page).not.toHaveURL(/#\/profile$/);
  expect(requests).toEqual([{ call: 'DELETE /api/auth/withdraw', body: {} }]);
});
