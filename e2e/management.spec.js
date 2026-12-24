import { test, expect } from '@playwright/test';
import { button, login, mockApi } from './helpers';

let calls;

test.beforeEach(async ({ page }) => {
  calls = await mockApi(page);
  await login(page);
});

test.describe('팀 관리', () => {
  test.beforeEach(({ page }) => page.goto('/#/teams'));

  const team = (page, name) => page.getByRole('link').filter({ hasText: name });

  test('팀을 만들면 목록에 나타나고 입력창이 비워진다', async ({ page }) => {
    const input = page.getByPlaceholder(/새 팀 이름/);
    await input.fill('새로운팀');
    await button(page, '팀 생성').click();

    await expect(team(page, '새로운팀')).toBeVisible();
    await expect(input).toHaveValue('');
  });

  test('팀을 삭제하면 그 팀만 사라진다', async ({ page }) => {
    await button(page, '팀 다른팀 삭제').click();
    await button(page, '삭제').click();

    await expect(team(page, '다른팀')).toBeHidden();
    await expect(team(page, 'FC테스트')).toBeVisible();
    expect(calls).toContain('DELETE /api/teams/2');
  });

  test('삭제를 취소하면 팀이 남는다', async ({ page }) => {
    await button(page, '팀 다른팀 삭제').click();
    await button(page, '취소').click();

    await expect(team(page, '다른팀')).toBeVisible();
    expect(calls.filter((call) => call.startsWith('DELETE'))).toEqual([]);
  });
});

test.describe('선수 관리', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#/teams/1/players');
    await expect(page.getByText('선수 목록 (11명)')).toBeVisible();
  });

  const nameInput = (page) => page.getByPlaceholder(/선수 이름/);
  const numberInput = (page) => page.getByPlaceholder(/등번호/);

  test('선수를 등록한다', async ({ page }) => {
    await button(page, '새 선수 등록').click();
    await button(page, 'FW').click();
    await nameInput(page).fill('손흥민');
    await numberInput(page).fill('77');
    await button(page, '등록').click();

    await expect(page.getByText('선수 목록 (12명)')).toBeVisible();
    await expect(button(page, '손흥민 수정')).toBeVisible();
    await expect(page.getByText('등번호: 77')).toBeVisible();
  });

  test('등록한 뒤 다시 열면 입력창이 비어 있다', async ({ page }) => {
    await button(page, '새 선수 등록').click();
    await button(page, 'FW').click();
    await nameInput(page).fill('손흥민');
    await numberInput(page).fill('77');
    await button(page, '등록').click();
    await expect(page.getByText('선수 목록 (12명)')).toBeVisible();

    await button(page, '새 선수 등록').click();
    await expect(nameInput(page)).toHaveValue('');
    await expect(numberInput(page)).toHaveValue('');
  });

  test('포지션을 고르지 않으면 등록하지 않는다', async ({ page }) => {
    await button(page, '새 선수 등록').click();
    await nameInput(page).fill('손흥민');
    await numberInput(page).fill('77');
    await button(page, '등록').click();

    await expect(page.getByText('모든 필드를 입력해주세요.')).toBeVisible();
    expect(calls.filter((call) => call.startsWith('POST'))).toEqual([]);
  });

  test('기존 정보를 불러와 선수를 수정한다', async ({ page }) => {
    await button(page, '선수3 수정').click();
    await expect(nameInput(page)).toHaveValue('선수3');
    await expect(numberInput(page)).toHaveValue('3');

    await nameInput(page).fill('이강인');
    await numberInput(page).fill('88');
    await button(page, '수정').click();

    await expect(button(page, '이강인 수정')).toBeVisible();
    await expect(page.getByText('등번호: 88')).toBeVisible();
    await expect(button(page, '선수3 수정')).toBeHidden();
    expect(calls).toContain('PUT /api/teams/1/players/3');
  });

  test('선수를 삭제한다', async ({ page }) => {
    await button(page, '선수3 삭제').click();
    await button(page, '삭제').click();

    await expect(page.getByText('선수 목록 (10명)')).toBeVisible();
    await expect(button(page, '선수3 수정')).toBeHidden();
    expect(calls).toContain('DELETE /api/teams/1/players/3');
  });
});
