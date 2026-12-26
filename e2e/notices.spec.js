import { test, expect } from '@playwright/test';
import { NOTICES, button, login, mockApi, mockNotices } from './helpers';

const REMOTE_CONFIG = 'https://firebaseremoteconfig.googleapis.com/**';

test.use({ timezoneId: 'Asia/Seoul' });

const bell = (page) => page.getByRole('banner').getByRole('link', { name: /^알림/ });
const section = (page, name) => page.locator('section').filter({ has: page.getByRole('heading', { name }) });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-26T12:00:00+09:00'));
  await mockApi(page);
  await login(page);
});

test('새 소식이 있으면 종에 점이 있고, 알림을 보고 돌아오면 사라진다', async ({ page }) => {
  await page.goto('/#/teams');
  await expect(bell(page)).toHaveAccessibleName('알림, 새 소식 있음');
  await bell(page).click();

  await expect(page).toHaveURL(/#\/notices$/);
  await expect(page.getByRole('banner')).toContainText('알림');
  await expect(section(page, '새 소식').getByRole('listitem')).toHaveCount(2);
  await expect(section(page, '지난 소식')).toHaveCount(0);

  await button(page, '뒤로 가기').click();
  await expect(bell(page)).toHaveAccessibleName('알림');
  await page.reload();
  await expect(page.getByRole('link', { name: /다른팀/ })).toBeVisible();
  await expect(bell(page)).toHaveAccessibleName('알림');

  // 모두 읽었으면 나누지 않고 보여줍니다.
  await bell(page).click();
  await expect(page.getByRole('listitem')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: /소식/ })).toHaveCount(0);
});

test('안 본 소식만 위에 모으고, 내용과 날짜, 링크를 보여준다', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('seenNoticeIds', '[1]'));
  await page.goto('/#/notices');

  const fresh = section(page, '새 소식').getByRole('listitem');
  await expect(fresh).toHaveCount(1);
  await expect(fresh.getByRole('img', { name: '새 소식' })).toBeVisible();
  await expect(fresh).toContainText('2025년 12월 19일 · 자세히 보기');
  await expect(fresh.getByRole('link')).toHaveAttribute('href', NOTICES[1].url);

  const old = section(page, '지난 소식').getByRole('listitem');
  await expect(old).toHaveText(/공유 카드를 넘겨보기 쉬워졌어요다음 카드가 옆에 살짝 보여요\.12월 25일$/);
  await expect(old.getByRole('link')).toHaveCount(0);
});

test('알림이 없으면 안내하고, 웹 주소가 아닌 링크는 열지 않는다', async ({ page }) => {
  await mockNotices(page, '');
  await page.goto('/#/notices');
  await expect(page.getByText('새 알림이 없어요')).toBeVisible();

  await mockNotices(page, JSON.stringify([{ id: 1, title: '이상한 링크', url: 'javascript:alert(1)' }]));
  await page.evaluate(() => indexedDB.deleteDatabase('firebase_remote_config'));
  await page.reload();
  await expect(page.getByText('이상한 링크')).toBeVisible();
  await expect(page.getByRole('listitem').getByRole('link')).toHaveCount(0);
});

test('불러오지 못하면 알리고, 다시 시도하면 나온다', async ({ page }) => {
  await page.route(REMOTE_CONFIG, (route) => route.abort());
  await page.goto('/#/notices');
  await expect(page.getByRole('alert')).toContainText('알림을 불러오지 못했어요');
  expect(await page.evaluate(() => localStorage.getItem('seenNoticeIds'))).toBeNull();

  await page.unroute(REMOTE_CONFIG);
  await mockNotices(page);
  await button(page, '다시 시도').click();
  await expect(page.getByRole('listitem')).toHaveCount(2);
});

test('이전에 받은 알림은 연결이 끊겨도 볼 수 있다', async ({ page }) => {
  await page.goto('/#/notices');
  await expect(page.getByRole('listitem')).toHaveCount(2);

  await page.route(REMOTE_CONFIG, (route) => route.abort());
  await page.clock.setFixedTime(new Date('2026-12-26T14:00:00+09:00')); // 다시 받아야 하는 1시간이 지난 뒤
  await page.reload();
  await expect(page.getByRole('listitem')).toHaveCount(2);
});

test('로그인하지 않으면 종이 없고, 알림 화면은 첫 화면으로 보낸다', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL });
  await mockApi(page);
  await page.goto('/#/teams');
  await expect(page.getByRole('link', { name: '로그인하고 시작하기' })).toBeVisible();
  await expect(bell(page)).toHaveCount(0);
  await page.goto('/#/notices');
  await expect(page).toHaveURL(/#\/$/);
  await page.close();
});
