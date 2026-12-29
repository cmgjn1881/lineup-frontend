import { test, expect } from '@playwright/test';
import { IDENTITIES, button, login, mockApi } from './helpers';

const GOOGLE = { provider: 'google', email: 'google@example.com', linkedAt: '2026-12-28T00:00:00Z' };
const TEAMS = {
  mine: [{ teamId: 1, name: 'FC 새벽' }, { teamId: 2, name: '회사 축구팀' }],
  other: [{ teamId: 11, name: '주말 풋살' }, { teamId: 12, name: '대학 동문 FC' }],
};

const mergeRequired = (myTeams, otherTeams) => ({
  status: 409,
  json: {
    status: 'MERGE_REQUIRED', mergeToken: 'merge-token', expiresInSeconds: 600, provider: 'google', otherEmail: GOOGLE.email,
    maxTeams: 2, keepCount: Math.min(2, myTeams.length + otherTeams.length), myTeams, otherTeams,
  },
});

// 구글 화면을 대신해 바로 앱으로 돌려보내고, 연결과 합치기 요청을 기록합니다.
const setup = async (page, { linkReply, mergeReply, googleResult } = {}) => {
  const requests = { authorize: [], link: [], merge: [] };
  const identities = [...IDENTITIES];
  await login(page);
  await mockApi(page, { identities });
  await page.route('https://accounts.google.com/**', (route) => {
    const params = new URL(route.request().url()).searchParams;
    requests.authorize.push(Object.fromEntries(params));
    const payload = Buffer.from(JSON.stringify({ nonce: params.get('nonce') })).toString('base64url');
    const result = new URLSearchParams({ state: params.get('state'), id_token: `h.${payload}.s`, ...googleResult });
    return route.fulfill({ status: 302, headers: { location: `${params.get('redirect_uri')}#${result}` } });
  });
  const reply = (name, custom, status) => (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fallback();
    requests[name].push({ body: request.postDataJSON(), authorization: request.headers().authorization });
    if (custom) return route.fulfill(custom);
    identities.push(GOOGLE);
    return route.fulfill({ json: { status, identities } });
  };
  await page.route('**/api/auth/link', reply('link', linkReply, 'LINKED'));
  await page.route('**/api/auth/link/merge', reply('merge', mergeReply, 'MERGED'));
  await page.goto('/#/profile');
  return requests;
};

const link = (page) => button(page, '구글 계정 연결하기').click();
const expectLinked = async (page) => {
  await expect(page).toHaveURL(/#\/profile$/);
  await expect(page.getByText(GOOGLE.email)).toBeVisible();
  await expect(page.getByText('연결됨', { exact: true })).toHaveCount(2);
  await expect(button(page, '구글 계정 연결하기')).toBeHidden();
};

test('연결되지 않은 구글 계정을 연결한다', async ({ page }) => {
  const requests = await setup(page);
  await expect(page.getByText('tester@example.com')).toBeVisible();
  await expect(page.getByText('구글로도 로그인할 수 있어요')).toBeVisible();
  await expect(button(page, '카카오 계정 연결하기')).toHaveCount(0);

  await link(page);
  await expect(page.getByText('구글 계정을 연결했어요.')).toBeVisible();
  await expectLinked(page);
  expect(requests.link).toEqual([
    { body: { provider: 'google', idToken: expect.stringMatching(/^h\./) }, authorization: 'Bearer test' },
  ]);
  // 로그인은 카카오로 한 그대로입니다.
  await expect(page.getByText('카카오 계정으로 로그인')).toBeVisible();
});

for (const [name, options, message] of [
  ['구글에서 취소하면', { googleResult: { error: 'access_denied' } }, '구글 로그인을 취소했어요'],
  [
    '서버가 거절하면',
    { linkReply: { status: 400, json: { message: '이미 다른 구글 계정이 연결되어 있습니다.' } } },
    '이미 다른 구글 계정이 연결되어 있습니다.',
  ],
]) {
  test(`${name} 이유를 보여주고, 로그인을 유지한 채 내 정보로 돌아간다`, async ({ page }) => {
    await setup(page, options);
    await link(page);
    await expect(page.getByRole('heading', { name: '연결하지 못했어요' })).toBeVisible();
    await expect(page.getByRole('alert')).toContainText(message);
    await button(page, '내 정보로 돌아가기').click();
    await expect(button(page, '구글 계정 연결하기')).toBeVisible();
  });
}

test.describe('합쳐도 팀이 2개 이하면', () => {
  const linkReply = mergeRequired(TEAMS.mine.slice(0, 1), TEAMS.other.slice(0, 1));

  test('확인한 뒤 모든 팀을 남기고 합친다', async ({ page }) => {
    const requests = await setup(page, { linkReply });
    await link(page);
    const dialog = page.getByRole('dialog', { name: '팀을 합칠까요?' });
    await expect(dialog).toContainText('구글 계정(google@example.com)에 이미 팀이 있어요.');
    await expect(dialog.getByRole('listitem')).toHaveText(['FC 새벽카카오', '주말 풋살구글']);
    expect(requests.merge).toEqual([]);

    await dialog.getByRole('button', { name: '합치기' }).click();
    await expect(page.getByText('두 계정을 합쳤어요.')).toBeVisible();
    await expect(dialog).toBeHidden();
    await expectLinked(page);
    expect(requests.merge.map(({ body }) => body)).toEqual([{ mergeToken: 'merge-token', keepTeamIds: [1, 11] }]);
  });

  test('취소하면 합치지 않고, 새로고침해도 다시 묻지 않는다', async ({ page }) => {
    const requests = await setup(page, { linkReply });
    await link(page);
    await button(page, '취소').click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.reload();
    await expect(button(page, '구글 계정 연결하기')).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(requests.merge).toEqual([]);
  });
});

test.describe('합치면 팀이 2개를 넘으면', () => {
  const linkReply = mergeRequired(TEAMS.mine, TEAMS.other);
  const team = (page, name) => page.getByRole('checkbox', { name });

  test('남길 팀을 고르고, 삭제될 팀을 확인한 뒤 합친다', async ({ page }) => {
    const requests = await setup(page, { linkReply });
    await link(page);
    await expect(page.getByRole('heading', { name: '남길 팀을 2개 골라주세요' })).toBeVisible();
    await expect(page.getByText('두 계정의 팀을 합치면 4개예요.')).toBeVisible();
    await expect(button(page, '팀을 2개 더 골라주세요')).toBeDisabled();

    await team(page, 'FC 새벽').click();
    await expect(button(page, '팀을 1개 더 골라주세요')).toBeDisabled();
    await team(page, '주말 풋살').click();
    await expect(page.getByText('회사 축구팀, 대학 동문 FC 팀은 선수, 라인업과 함께 삭제되고 되돌릴 수 없어요.')).toBeVisible();

    // 더 고를 수는 없고, 고른 팀을 풀면 바꿀 수 있습니다.
    await team(page, '회사 축구팀').click();
    await expect(team(page, '회사 축구팀')).not.toBeChecked();
    await team(page, 'FC 새벽').click();
    await team(page, '회사 축구팀').click();

    // 합치기 전에 한 번 더 묻고, 취소하면 고른 팀을 그대로 둡니다.
    await button(page, '2개 남기고 합치기').click();
    const dialog = page.getByRole('dialog', { name: '계정을 합칠까요?' });
    await expect(dialog).toContainText('FC 새벽, 대학 동문 FC 팀은 선수, 라인업과 함께 삭제돼요.');
    await dialog.getByRole('button', { name: '취소' }).click();
    await expect(dialog).toBeHidden();
    await expect(team(page, '회사 축구팀')).toBeChecked();
    expect(requests.merge).toEqual([]);

    await button(page, '2개 남기고 합치기').click();
    await button(page, '합치기').click();
    await expect(page.getByText('두 계정을 합쳤어요.')).toBeVisible();
    await expectLinked(page);
    expect(requests.merge.map(({ body }) => body)).toEqual([{ mergeToken: 'merge-token', keepTeamIds: [11, 2] }]);
  });

  test('뒤로 가면 합치지 않고 내 정보로 돌아간다', async ({ page }) => {
    const requests = await setup(page, { linkReply });
    await link(page);
    await expect(page.getByText('남길 팀 선택')).toBeVisible();
    await button(page, '뒤로 가기').click();
    await expect(button(page, '구글 계정 연결하기')).toBeVisible();
    expect(requests.merge).toEqual([]);
  });

  for (const [name, mergeReply, message, url] of [
    [
      '시간이 지나 만료되면 내 정보로 돌아간다',
      { status: 400, json: { message: '계정 합치기 요청이 만료되었습니다. 다시 연결해 주세요.' } },
      '계정 합치기 요청이 만료되었습니다.',
      /#\/profile$/,
    ],
    ['서버 오류면 고른 팀을 유지하고 다시 시도할 수 있다', { status: 500, json: {} }, '계정을 합치지 못했습니다.', /#\/profile\/merge$/],
  ]) {
    test(name, async ({ page }) => {
      await setup(page, { linkReply, mergeReply });
      await link(page);
      await team(page, 'FC 새벽').click();
      await team(page, '주말 풋살').click();
      await button(page, '2개 남기고 합치기').click();
      await button(page, '합치기').click();
      await expect(page.getByText(message)).toBeVisible();
      await expect(page).toHaveURL(url);
      if (mergeReply.status === 500) await expect(button(page, '2개 남기고 합치기')).toBeEnabled();
    });
  }
});

test('합칠 정보 없이 남길 팀 화면을 열면 내 정보로 간다', async ({ page }) => {
  await setup(page);
  await page.goto('/#/profile/merge');
  await expect(page).toHaveURL(/#\/profile$/);
});

test('연결된 계정을 불러오지 못하면 다시 시도할 수 있다', async ({ page }) => {
  let isDown = true;
  await login(page);
  await mockApi(page);
  await page.route('**/api/auth/info', (route) => (isDown ? route.fulfill({ status: 500, json: {} }) : route.fallback()));
  await page.goto('/#/profile');
  await expect(page.getByRole('alert')).toContainText('연결된 계정을 불러오지 못했어요');
  isDown = false;
  await button(page, '다시 시도').click();
  await expect(page.getByText('tester@example.com')).toBeVisible();
});
