import { test, expect } from '@playwright/test';
import { button, mockApi } from './helpers';

const base64Url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

// 구글 로그인 화면을 대신해, 요청을 확인하고 바로 앱으로 돌려보냅니다.
const mockGoogle = async (page, respond) => {
  const requests = [];
  await page.route('https://accounts.google.com/**', (route) => {
    const params = new URL(route.request().url()).searchParams;
    requests.push(Object.fromEntries(params));
    const nonce = params.get('nonce');
    // 이름에 한글이 있어도 토큰을 읽을 수 있어야 합니다.
    const idToken = `h.${base64Url({ nonce, name: '구글러' })}.s`;
    const result = new URLSearchParams({ state: params.get('state'), id_token: idToken, ...respond?.() });
    return route.fulfill({ status: 302, headers: { location: `${params.get('redirect_uri')}#${result}` } });
  });
  return requests;
};

const mockServer = async (page, response) => {
  const bodies = [];
  await page.route('**/auth/social-login', (route) => {
    bodies.push(route.request().postDataJSON());
    return route.fulfill(response);
  });
  return bodies;
};

const SUCCESS = {
  json: { accessToken: 'a', refreshToken: 'r', userId: 1, username: '구글러', email: 'google@example.com' },
};

const start = async (page) => {
  await page.goto('/');
  await button(page, '구글로 시작하기').click();
};

test.beforeEach(({ page }) => mockApi(page));

test('구글로 로그인하면 홈으로 가고, 내 정보에 구글 계정으로 표시된다', async ({ page, baseURL }) => {
  const requests = await mockGoogle(page);
  const bodies = await mockServer(page, SUCCESS);
  await start(page);

  await expect(page).toHaveURL(/#\/teams$/);
  await expect(page.getByRole('heading', { name: '내 팀' })).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(requests[0]).toMatchObject({
    client_id: 'test-google',
    redirect_uri: `${baseURL}/google-redirect.html`,
    response_type: 'id_token',
  });
  expect(bodies).toEqual([{ provider: 'google', idToken: expect.stringMatching(/^h\..+\.s$/) }]);

  // 받은 토큰은 남기지 않습니다.
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('google-')))).toEqual([]);

  // 새로고침해도 로그인 수단을 기억합니다.
  await page.goto('/#/profile');
  await page.reload();
  await expect(page.getByText('구글 계정으로 로그인')).toBeVisible();
  await expect(page.getByText('google@example.com')).toBeVisible();
});

test('탈퇴 후 다시 로그인할 때만 구글 동의 화면을 요청한다', async ({ page }) => {
  let isCancelled = false;
  const requests = await mockGoogle(page, () => (isCancelled ? { error: 'access_denied', id_token: '' } : {}));
  await mockServer(page, SUCCESS);
  await page.route('**/auth/withdraw', (route) => route.fulfill({ status: 204 }));
  await page.route('**/auth/logout', (route) => route.fulfill({ json: {} }));
  await start(page);
  await expect(page.getByRole('heading', { name: '내 팀' })).toBeVisible();

  await page.goto('/#/profile');
  await button(page, '계정 탈퇴').click();
  await button(page, '탈퇴하기').click();

  // 동의 화면에서 취소하면 다음에도 다시 요청합니다.
  isCancelled = true;
  await button(page, '구글로 시작하기').click();
  await expect(page.getByRole('alert')).toContainText('구글 로그인을 취소했어요');
  isCancelled = false;
  await button(page, '로그인 화면으로 돌아가기').click();
  await button(page, '구글로 시작하기').click();
  await expect(page.getByRole('heading', { name: '내 팀' })).toBeVisible();

  // 재가입한 뒤에는 평소처럼 계정만 고릅니다.
  await page.goto('/#/profile');
  await button(page, '로그아웃').click();
  await page.getByRole('dialog').getByRole('button', { name: '로그아웃' }).click();
  await button(page, '구글로 시작하기').click();
  await expect(page.getByRole('heading', { name: '내 팀' })).toBeVisible();

  expect(requests.map(({ prompt }) => prompt)).toEqual([
    'select_account',
    'select_account consent',
    'select_account consent',
    'select_account',
  ]);
});

for (const [name, respond, message] of [
  ['취소하면', () => ({ error: 'access_denied', id_token: '' }), '구글 로그인을 취소했어요'],
  ['다른 곳에서 시작한 응답(state)이면', () => ({ state: 'other' }), '구글 로그인을 확인하지 못했어요'],
  ['다른 요청의 토큰(nonce)이면', () => ({ id_token: `h.${base64Url({ nonce: 'other' })}.s` }), '구글 로그인을 확인하지 못했어요'],
]) {
  test(`${name} 서버에 보내지 않고 이유를 보여준다`, async ({ page }) => {
    await mockGoogle(page, respond);
    const bodies = await mockServer(page, SUCCESS);
    await start(page);

    await expect(page.getByRole('alert')).toContainText(message);
    await button(page, '로그인 화면으로 돌아가기').click();
    await expect(button(page, '구글로 시작하기')).toBeVisible();
    expect(bodies).toEqual([]);
  });
}

test('서버가 거절하면 서버의 안내를 보여준다', async ({ page }) => {
  await mockGoogle(page);
  await mockServer(page, { status: 400, json: { status: 400, message: '유효하지 않은 구글 토큰입니다.' } });
  await start(page);
  await expect(page.getByRole('alert')).toContainText('유효하지 않은 구글 토큰입니다.');
});

test('로그인 결과 없이 처리 화면을 열면 첫 화면으로 간다', async ({ page }) => {
  await page.goto('/#/google/callback');
  await expect(button(page, '구글로 시작하기')).toBeVisible();
});

test.describe('카카오톡 안의 브라우저', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 KAKAOTALK/25.8' });

  test('구글로 이동하지 않고 다른 브라우저로 열도록 안내한다', async ({ page }) => {
    const requests = await mockGoogle(page);
    await start(page);
    await expect(page.getByText('Safari나 Chrome에서 열어 주세요')).toBeVisible();
    expect(requests).toEqual([]);
  });
});
