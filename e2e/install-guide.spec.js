import { test, expect } from '@playwright/test';
import { login, mockApi } from './helpers';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const IPHONE_SAFARI = `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`;
const MAC_SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const CHROME_MOBILE = 'AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36';
const ANDROID = `Mozilla/5.0 (Linux; Android 15; SM-S921N) ${CHROME_MOBILE}`;
const ANDROID_WEBVIEW = `Mozilla/5.0 (Linux; Android 15; SM-S921N; wv) ${CHROME_MOBILE}`;

const DAY = 24 * 60 * 60 * 1000;

const guide = (page) => page.getByRole('dialog');

const setTouchPoints = (page, count) =>
  page.addInitScript((value) => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => value }), count);

test.beforeEach(({ page }) => mockApi(page));

const SHOWN = [
  { name: 'iPhone Safari', userAgent: IPHONE_SAFARI, text: 'Safari의 공유 버튼', returnsAfter7Days: true },
  { name: 'iPhone Chrome', userAgent: `${IPHONE} CriOS/140.0 Mobile/15E148 Safari/604.1`, text: '브라우저의 공유 버튼', returnsAfter7Days: true },
  { name: 'iPhone 카카오톡', userAgent: `${IPHONE} Mobile/15E148 KAKAOTALK 25.8.0`, text: 'Safari로 열기', returnsAfter7Days: true },
  { name: 'iPhone 인스타그램', userAgent: `${IPHONE} Mobile/15E148 Instagram 390.0`, text: '외부 브라우저로 열기', returnsAfter7Days: true },
  { name: 'iPad', userAgent: MAC_SAFARI, touchPoints: 5, text: 'Safari의 공유 버튼', returnsAfter7Days: true },
  { name: 'Android', userAgent: ANDROID, text: '앱에서 보기', returnsAfter7Days: false },
  { name: 'Android 카카오톡', userAgent: `${ANDROID_WEBVIEW} KAKAOTALK/25.8`, text: '앱에서 보기', returnsAfter7Days: false },
];

for (const { name, userAgent, touchPoints, text, returnsAfter7Days } of SHOWN) {
  test.describe(name, () => {
    test.use({ userAgent });

    test('안내가 뜨고, 닫으면 기억한다', async ({ page }) => {
      if (touchPoints) await setTouchPoints(page, touchPoints);
      await page.goto('/');
      await expect(guide(page)).toContainText(text);

      await guide(page).getByRole('button').click();
      await expect(guide(page)).toBeHidden();

      await page.reload();
      await expect(page.getByRole('button', { name: '카카오로 시작하기' })).toBeVisible();
      await expect(guide(page)).toBeHidden();

      await page.clock.setFixedTime(new Date(Date.now() + 8 * DAY));
      await page.reload();
      await expect(page.getByRole('button', { name: '카카오로 시작하기', includeHidden: true })).toBeVisible();
      await expect(guide(page)).toBeVisible({ visible: returnsAfter7Days });
    });
  });
}

const HIDDEN = [
  { name: 'Windows PC', userAgent: WINDOWS },
  { name: 'Mac', userAgent: MAC_SAFARI, touchPoints: 0 },
  { name: '우리 Android 앱의 웹뷰', userAgent: ANDROID_WEBVIEW },
  { name: '홈 화면에 추가한 iPhone 앱', userAgent: IPHONE_SAFARI, standalone: true },
];

for (const { name, userAgent, touchPoints, standalone } of HIDDEN) {
  test.describe(name, () => {
    test.use({ userAgent });

    test('안내가 뜨지 않는다', async ({ page }) => {
      if (touchPoints !== undefined) await setTouchPoints(page, touchPoints);
      if (standalone) {
        await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
      }
      await page.goto('/');
      await expect(page.getByRole('button', { name: '카카오로 시작하기' })).toBeVisible();
      await expect(guide(page)).toBeHidden();
    });
  });
}

test.describe('링크', () => {
  test.describe('Android', () => {
    test.use({ userAgent: ANDROID });
    test('Play 스토어로 연결된다', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('link', { name: '앱에서 보기' })).toHaveAttribute(
        'href',
        'https://play.google.com/store/apps/details?id=com.wiseduck.squadbuilder'
      );
    });
  });

  test.describe('iPhone 카카오톡', () => {
    test.use({ userAgent: `${IPHONE} Mobile/15E148 KAKAOTALK 25.8.0` });
    test('외부 브라우저로 현재 주소를 연다', async ({ page, baseURL }) => {
      await page.goto('/');
      const href = await page.getByRole('link', { name: 'Safari로 열기' }).getAttribute('href');
      expect(href).toContain(`kakaotalk://web/openExternal?url=${encodeURIComponent(baseURL)}`);
    });
  });
});

test.describe('로그인된 사용자', () => {
  test.use({ userAgent: IPHONE_SAFARI });
  test('안내가 뜨지 않는다', async ({ page }) => {
    await login(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: '내 팀' })).toBeVisible();
    await expect(guide(page)).toBeHidden();
  });
});
