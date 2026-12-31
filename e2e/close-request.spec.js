import { test, expect } from '@playwright/test';
import { button, icons, login, mockApi, openFormation, loadSavedFormation } from './helpers';

// 테스트 브라우저에는 안드로이드의 뒤로가기 버튼이 없습니다. Esc가 같은 닫기 요청(CloseWatcher)을 보냅니다.
const pressBack = (page) => page.keyboard.press('Escape');
const dialog = (page) => page.getByRole('dialog');

// 창만 닫히고 화면은 그대로인지 확인합니다.
const expectClosesOnly = async (page) => {
  const url = page.url();
  await expect(dialog(page)).toBeVisible();
  await pressBack(page);
  await expect(dialog(page)).toBeHidden();
  expect(page.url()).toBe(url);
};

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await login(page);
});

for (const isSupported of [true, false]) {
  test.describe(isSupported ? '뒤로가기로 닫기' : 'CloseWatcher가 없는 브라우저의 Esc', () => {
    test.beforeEach(async ({ page }) => {
      if (!isSupported) await page.addInitScript(() => delete window.CloseWatcher);
    });

    test('포메이션 화면의 시트와 창이 닫히고, 다시 열어도 닫힌다', async ({ page }) => {
      await openFormation(page);
      expect(await page.evaluate(() => 'CloseWatcher' in window)).toBe(isSupported);
      for (const name of ['출전 현황', /^대형 바꾸기/, '포메이션 공유', '포메이션 초기화', '출전 현황']) {
        await page.getByRole('button', { name }).first().click();
        await expectClosesOnly(page);
      }
      await expect(icons(page)).toHaveCount(11);
    });

    test('저장 시트는 날짜 선택에서 입력 화면으로 돌아간 뒤 닫힌다', async ({ page }) => {
      await openFormation(page);
      await loadSavedFormation(page);
      await button(page, '포메이션 저장하기').click();
      const name = page.getByPlaceholder('예: 공격형 4-3-3');
      await name.fill('바꾼 이름');
      await page.getByRole('button', { name: /^날짜/ }).click();
      await expect(name).toBeHidden();
      await pressBack(page);
      await expect(name).toHaveValue('바꾼 이름');
      await expectClosesOnly(page);
    });

    test('선수 화면의 번호판, 시트, 메뉴, 확인 창이 하나씩 닫힌다', async ({ page }) => {
      await page.goto('/#/teams/1/players');
      await button(page, '추가').click();
      await button(page, '번호판').click();
      await pressBack(page);
      await expect(button(page, '번호판')).toBeVisible();
      await expectClosesOnly(page);

      await button(page, '선수1 수정').click();
      await expectClosesOnly(page);

      await button(page, '선수1 더보기').click();
      await pressBack(page);
      await expect(button(page, '삭제')).toBeHidden();
      await button(page, '선수1 더보기').click();
      await button(page, '삭제').click();
      await expectClosesOnly(page);
      await expect(button(page, '선수1 수정')).toBeVisible();
    });

    test('팀 추가와 이름 수정, 로그아웃 창이 닫힌다', async ({ page }) => {
      await mockApi(page, { teams: [{ teamId: 1, name: 'FC테스트', createdAt: '2026-01-01T00:00:00' }] });
      await page.goto('/#/teams');
      await button(page, '팀 추가하기').click();
      await expectClosesOnly(page);
      await page.goto('/#/teams/1');
      await button(page, 'FC테스트 더보기').click();
      await button(page, '팀 이름 수정').click();
      await expectClosesOnly(page);
      await page.goto('/#/profile');
      await button(page, '로그아웃').click();
      await expectClosesOnly(page);
    });
  });
}

test('나가기 확인 창에서 뒤로가기를 하면 화면에 머물고, 다시 나가려 하면 또 묻는다', async ({ page }) => {
  await page.goto('/#/teams/1');
  await page.getByRole('link', { name: '새 라인업' }).click();
  await page.getByPlaceholder('이름 입력').fill('심판');
  for (let i = 0; i < 2; i += 1) {
    await page.goBack();
    await expect(page.getByText('저장하지 않은 변경사항이 있어요')).toBeVisible();
    await expectClosesOnly(page);
  }
  await expect(page.getByPlaceholder('이름 입력')).toHaveValue('심판');
});

test('창이 없으면 뒤로가기는 그대로 이전 화면으로 간다', async ({ page }) => {
  await page.goto('/#/teams/1');
  await page.getByRole('link', { name: '새 라인업' }).click();
  await button(page, '출전 현황').click();
  await expectClosesOnly(page);
  await page.goBack();
  await expect(page).toHaveURL(/#\/teams\/1$/);
});
