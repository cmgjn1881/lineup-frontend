import { test, expect } from '@playwright/test';
import { button, loadSavedFormation, login, mockApi, openFormation } from './helpers';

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
  await expect(page.getByLabel('경기 일시')).toHaveValue('2026-12-20T08:00');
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
  await page.getByLabel('경기 일시').fill('');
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
  await button(page, '취소').click();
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
