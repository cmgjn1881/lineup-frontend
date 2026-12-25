import { test, expect } from '@playwright/test';
import {
  SAVED_FORMATION, button, closeSaveSheet, fillQuarter, loadSavedFormation, login, mockApi, openFormation, swipe,
} from './helpers';

// 저장된 전술의 경기 일시는 UTC 12.19 23:00 = 한국 12.20 08:00입니다.
test.use({ timezoneId: 'Asia/Seoul' });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-01T00:00:00Z'));
  await mockApi(page);
  await login(page);
  await openFormation(page);
});

const TITLE = 'FC테스트 vs 강남 유나이티드저장된 전술'; // 제목과 그 아래 포메이션 이름
const SUMMARY = '12.20 (일) 08:00 · 탄천 풋살장';
const title = (page) => page.locator('header');
const summary = (page) => page.getByText(/탄천 풋살장|\d+\.\d+ \(.\)/);
const openSaveModal = (page) => button(page, '포메이션 저장하기').click();

const field = (page, label) => page.getByRole('button', { name: new RegExp(`^${label}`) }); // 날짜, 시간 칸

const save = async (page) => {
  const request = page.waitForRequest((req) => /^(POST|PUT)$/.test(req.method()) && req.url().includes('/api/formation'));
  await button(page, '저장').click();
  return (await request).postDataJSON();
};

test('불러오면 화면과 저장 창에 한국 시각으로 표시하고, 그대로 저장하면 값이 바뀌지 않는다', async ({ page }) => {
  await loadSavedFormation(page);
  await expect(title(page)).toContainText(TITLE);
  await expect(summary(page)).toHaveText(SUMMARY);

  await openSaveModal(page);
  await expect(page.getByLabel('상대 팀')).toHaveValue('강남 유나이티드');
  await expect(field(page, '날짜')).toContainText('12월 20일 (일)');
  await expect(field(page, '시간')).toContainText('오전 8:00');
  await expect(page.getByLabel('장소')).toHaveValue('탄천 풋살장');
  expect(await save(page)).toMatchObject({
    matchAt: '2026-12-19T23:00:00.000Z',
    matchPlace: '탄천 풋살장',
    opponent: '강남 유나이티드',
  });
});

test('경기 일시와 장소를 지우고 저장하면 다시 불러와도 비어 있다', async ({ page }) => {
  await loadSavedFormation(page);
  await openSaveModal(page);
  await field(page, '날짜').click();
  await button(page, '지우기').click();
  await expect(field(page, '날짜')).toContainText('날짜 선택');
  await expect(field(page, '시간')).toContainText('시간 선택');
  await page.getByLabel('장소').fill('');
  expect(await save(page)).toMatchObject({ matchAt: null, matchPlace: '', clearMatch: true });
  await expect(title(page)).toContainText(TITLE);
  await expect(summary(page)).toBeHidden();

  await loadSavedFormation(page);
  await expect(title(page)).toContainText(TITLE);
  await expect(summary(page)).toBeHidden();
});

test('고치다 취소하면 저장된 경기 정보로 돌아온다', async ({ page }) => {
  await loadSavedFormation(page);
  await openSaveModal(page);
  await page.getByLabel('상대 팀').fill('다른 팀');
  await closeSaveSheet(page);
  await expect(title(page)).toContainText(TITLE);
  await expect(summary(page)).toHaveText(SUMMARY);
  await openSaveModal(page);
  await expect(page.getByLabel('상대 팀')).toHaveValue('강남 유나이티드');
});

test('초기화하면 경기 정보도 비운다', async ({ page }) => {
  await loadSavedFormation(page);
  await button(page, '포메이션 초기화').click();
  await button(page, '초기화').click();
  await expect(title(page)).toHaveText('FC테스트새 라인업');
  await expect(summary(page)).toBeHidden();
});

test('저장 개수 제한을 넘으면 서버가 알려준 이유를 보여준다', async ({ page }) => {
  const message = '포메이션은 팀당 최대 100개까지 생성할 수 있습니다.';
  await loadSavedFormation(page);
  await page.route('**/api/formation/7', (route) => route.fulfill({ status: 400, json: { status: 400, message } }));
  await openSaveModal(page);
  await button(page, '저장').click();
  await expect(page.getByText(message)).toBeVisible();
});

test('상대 팀이 없으면 헤더에 우리 팀과 포메이션 이름만 보여준다', async ({ page }) => {
  await loadSavedFormation(page);
  await openSaveModal(page);
  await page.getByLabel('상대 팀').fill('');
  await save(page);
  await expect(title(page)).toHaveText('FC테스트저장된 전술');
  await expect(summary(page)).toHaveText(SUMMARY);
});

test.describe('경기 날짜와 시간 고르기', () => {
  const tab = (page, name) => page.getByRole('tab', { name: new RegExp(`^${name}`) });
  const option = (page, wheel, name) =>
    page.getByRole('listbox', { name: wheel, exact: true }).getByRole('option', { name, exact: true });
  const back = (page) => button(page, '이전 화면으로 돌아가기');

  test('날짜를 고르면 시간으로 넘어가고, 완료하면 저장할 값에 반영된다', async ({ page }) => {
    await fillQuarter(page);
    await openSaveModal(page);
    await page.getByLabel('포메이션 이름').fill('새 전술');
    await page.getByLabel('상대 팀').fill('강남 유나이티드');

    // 날짜가 없으면 시간을 눌러도 날짜부터 고릅니다.
    await field(page, '시간').click();
    await expect(tab(page, '날짜')).toHaveAttribute('aria-selected', 'true');
    await expect(tab(page, '시간')).toBeDisabled();
    await expect(button(page, '완료')).toBeDisabled();
    await expect(button(page, '지우기')).toBeHidden();

    await button(page, '다음 달').click();
    await expect(page.getByText('2027년 1월')).toBeVisible();
    await button(page, '1월 9일 (토)').click();
    await expect(tab(page, '시간')).toHaveAttribute('aria-selected', 'true');
    await expect(tab(page, '시간')).toContainText('오전 8:00');

    await option(page, '오전/오후', '오후').click();
    await option(page, '시', '9').click();
    await option(page, '분', '10').click();
    await expect(tab(page, '시간')).toContainText('오후 9:10');
    await button(page, '완료').click();

    await expect(field(page, '날짜')).toContainText('1월 9일 (토)');
    await expect(field(page, '시간')).toContainText('오후 9:10');
    expect(await save(page)).toMatchObject({
      name: '새 전술',
      opponent: '강남 유나이티드',
      matchAt: '2027-01-09T12:10:00.000Z',
    });
  });

  test('휠을 굴려 가운데에 온 값을 고른다', async ({ page }) => {
    await loadSavedFormation(page);
    await openSaveModal(page);
    await field(page, '시간').click();
    const hours = page.getByRole('listbox', { name: '시', exact: true });
    await expect.poll(() => hours.evaluate((element) => element.scrollTop)).toBe(7 * 44);
    await hours.evaluate((element) => element.scrollTo(0, 11 * 44));
    await expect(tab(page, '시간')).toContainText('오전 12:00');
    await button(page, '완료').click();
    expect(await save(page)).toMatchObject({ matchAt: '2026-12-19T15:00:00.000Z' }); // 한국 12.20 00:00
  });

  test('빠른 날짜는 오늘을 기준으로 하고, 시간이 있으면 날짜 화면에 머무른다', async ({ page }) => {
    await loadSavedFormation(page);
    await openSaveModal(page);
    await field(page, '날짜').click();
    // 오늘은 12월 1일 화요일입니다.
    for (const [name, day] of [
      ['이번 토요일', '12월 5일 (토)'],
      ['이번 일요일', '12월 6일 (일)'],
      ['다음 토요일', '12월 12일 (토)'],
    ]) {
      await button(page, name).click();
      await expect(tab(page, '날짜')).toContainText(day);
      await expect(button(page, day)).toHaveAttribute('aria-pressed', 'true');
    }
    await page.waitForTimeout(400);
    await expect(tab(page, '날짜')).toHaveAttribute('aria-selected', 'true');
  });

  test('완료하지 않고 돌아오면 고르던 값은 버리고 입력한 내용은 남는다', async ({ page }) => {
    await loadSavedFormation(page);
    await openSaveModal(page);
    await page.getByLabel('장소').fill('새 구장');
    await field(page, '날짜').click();
    await button(page, '이번 토요일').click();
    await back(page).click();
    await expect(field(page, '날짜')).toContainText('12월 20일 (일)');
    await expect(page.getByLabel('장소')).toHaveValue('새 구장');
  });

  test('5분 단위가 아닌 저장된 시각은 그대로 유지한다', async ({ page }) => {
    await page.route('**/api/formation/7', (route) =>
      route.request().method() === 'GET'
        ? route.fulfill({ json: { ...SAVED_FORMATION, matchAt: '2026-12-19T23:07:00Z' } })
        : route.fallback(),
    );
    await loadSavedFormation(page);
    await openSaveModal(page);
    await field(page, '시간').click();
    await expect(option(page, '분', '07')).toHaveAttribute('aria-selected', 'true');
    await button(page, '완료').click();
    expect(await save(page)).toMatchObject({ matchAt: '2026-12-19T23:07:00.000Z' });
  });
});

test.describe('손가락으로 끌기', () => {
  test.use({ hasTouch: true });

  test('시간 휠은 맨 위에서 아래로 끌어도 시트가 닫히지 않고, 제목을 끌면 닫힌다', async ({ page }) => {
    await loadSavedFormation(page);
    await openSaveModal(page);
    await field(page, '시간').click();
    const sheet = page.getByRole('dialog', { name: '경기 날짜와 시간' });
    await sheet.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)));

    const wheel = await page.getByRole('listbox', { name: '오전/오후' }).boundingBox();
    const top = (await sheet.boundingBox()).y;
    await swipe(page, { x: wheel.x + wheel.width / 2, y: wheel.y + 60 }, 120);
    await page.waitForTimeout(300);
    expect((await sheet.boundingBox()).y).toBe(top);

    await swipe(page, { x: 200, y: top + 35 }, 200);
    await expect(sheet).toBeHidden();
    await expect(summary(page)).toHaveText(SUMMARY);
  });
});

for (const [width, height] of [[375, 553], [320, 568]]) {
  test(`작은 화면(${width}x${height})에서도 저장 시트가 스크롤 없이 다 보인다`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await loadSavedFormation(page);
    await openSaveModal(page);
    const overflow = () =>
      page.getByRole('dialog').evaluate((sheet) =>
        [sheet, ...sheet.querySelectorAll('div')]
          .filter((element) => element.role !== 'listbox')
          .some((element) => element.scrollHeight > element.clientHeight + 1 && getComputedStyle(element).overflowY === 'auto'),
      );
    expect(await overflow()).toBe(false);
    await expect(button(page, '저장')).toBeInViewport({ ratio: 1 });
    await field(page, '날짜').click();
    await button(page, '이전 달').click();
    await button(page, '이전 달').click();
    await button(page, '이전 달').click();
    await button(page, '이전 달').click(); // 2026년 8월은 6주입니다.
    await expect(button(page, '8월 31일 (월)')).toBeInViewport({ ratio: 1 });
    expect(await overflow()).toBe(false);
    await expect(button(page, '완료')).toBeInViewport({ ratio: 1 });
  });
}
