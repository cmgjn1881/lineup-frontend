import { test, expect } from '@playwright/test';
import { button, login, mockApi } from './helpers';

// 카카오 로그인 화면을 대신해, 요청을 기록하고 바로 앱으로 돌려보냅니다.
const mockKakao = async (page, result) => {
  const requests = { authorize: [], token: [], server: [] };
  await page.route('https://kauth.kakao.com/oauth/authorize**', (route) => {
    const params = Object.fromEntries(new URL(route.request().url()).searchParams);
    requests.authorize.push(params);
    const query = new URLSearchParams({ code: 'code', state: params.state, ...result });
    return route.fulfill({ status: 302, headers: { location: `${params.redirect_uri}?${query}` } });
  });
  await page.route('https://kauth.kakao.com/oauth/token', (route) => {
    requests.token.push(Object.fromEntries(new URLSearchParams(route.request().postData())));
    return route.fulfill({ json: { access_token: 'kakao' }, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.route('**/auth/social-login', (route) => {
    requests.server.push(route.request().postDataJSON());
    return route.fulfill({ json: { accessToken: 'a', refreshToken: 'r', userId: 1, username: '테스터' } });
  });
  return requests;
};

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test('카카오로 로그인하면 홈으로 가고, 내 정보에 카카오 계정으로 표시된다', async ({ page, baseURL }) => {
  const requests = await mockKakao(page);
  await page.goto('/');
  await button(page, '카카오로 시작하기').click();
  await expect(page.getByRole('heading', { name: '내 팀' })).toBeVisible();

  const redirectUri = `${baseURL}/kakao-redirect.html`;
  expect(requests.authorize).toEqual([
    expect.objectContaining({ response_type: 'code', redirect_uri: redirectUri, scope: 'profile_nickname,account_email' }),
  ]);
  expect(requests.token).toEqual([
    { grant_type: 'authorization_code', client_id: requests.authorize[0].client_id, redirect_uri: redirectUri, code: 'code' },
  ]);
  expect(requests.server).toEqual([{ provider: 'kakao', accessToken: 'kakao' }]);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('kakao-')))).toEqual([]);

  await page.goto('/#/profile');
  await expect(page.getByText('카카오 계정으로 로그인')).toBeVisible();
});

for (const [name, result, message] of [
  ['취소하면', { error: 'access_denied', error_description: 'User denied access' }, '카카오 로그인을 취소했어요'],
  ['카카오가 오류를 알려주면', { error: 'server_error', error_description: '점검 중입니다' }, '점검 중입니다'],
  ['다른 곳에서 시작한 응답(state)이면', { state: 'other' }, '카카오 로그인을 확인하지 못했어요'],
]) {
  test(`${name} 로그인하지 않고 이유를 보여준다`, async ({ page }) => {
    const requests = await mockKakao(page, result);
    await page.goto('/');
    await button(page, '카카오로 시작하기').click();
    await expect(page.getByRole('alert')).toContainText(message);
    expect([...requests.token, ...requests.server]).toEqual([]);
  });
}

test('구글로 로그인한 계정에 카카오를 연결할 때는 카카오 계정을 확인하게 한다', async ({ page }) => {
  await login(page);
  await page.addInitScript(() => localStorage.setItem('socialProvider', 'google'));
  await mockApi(page, { identities: [{ provider: 'google', email: 'google@example.com' }] });
  const requests = await mockKakao(page);
  const links = [];
  await page.route('**/api/auth/link', (route) => {
    links.push(route.request().postDataJSON());
    return route.fulfill({ json: { status: 'LINKED', identities: [] } });
  });

  await page.goto('/#/profile');
  await button(page, '카카오 계정 연결하기').click();
  await expect(page.getByText('카카오 계정을 연결했어요.')).toBeVisible();
  await expect(page.getByText('구글 계정으로 로그인')).toBeVisible();
  expect(requests.authorize[0].prompt).toBe('select_account');
  expect(links).toEqual([{ provider: 'kakao', accessToken: 'kakao' }]);
  expect(requests.server).toEqual([]);
});
