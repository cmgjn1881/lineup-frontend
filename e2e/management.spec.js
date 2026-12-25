import { test, expect } from '@playwright/test';
import { button, login, mockApi, TEAMS } from './helpers';

let calls;

test.beforeEach(async ({ page }) => {
  calls = await mockApi(page);
  await login(page);
});

test.describe('팀 관리', () => {
  test.beforeEach(({ page }) => page.goto('/#/teams'));

  const team = (page, name) => page.getByRole('link').filter({ hasText: name });

  test('팀을 만들면 목록에 나타나고, 2개가 되면 더 추가할 수 없다', async ({ page }) => {
    await mockApi(page, { teams: TEAMS.slice(0, 1) });
    await page.reload();
    await button(page, '팀 추가하기').click();
    await page.getByPlaceholder(/새 팀 이름/).fill('새로운팀');
    await button(page, '팀 생성').click();

    await expect(team(page, '새로운팀')).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByText('팀은 최대 2개까지 만들 수 있어요.')).toBeVisible();
    await expect(button(page, '팀 추가하기')).toBeHidden();
  });

  test('팀을 삭제하면 확인을 거쳐 그 팀만 사라지고, 다시 추가할 수 있다', async ({ page }) => {
    await expect(team(page, '다른팀')).toBeVisible();
    await expect(button(page, '팀 추가하기')).toBeHidden();
    await button(page, '편집').click();
    await button(page, '팀 다른팀 삭제').click();
    await expect(page.getByText("정말로 '다른팀' 팀을 삭제하시겠습니까?")).toBeVisible();
    expect(calls).not.toContain('DELETE /api/teams/2');
    await button(page, '삭제').click();

    await expect(team(page, '다른팀')).toBeHidden();
    await expect(team(page, 'FC테스트')).toBeVisible();
    expect(calls).toContain('DELETE /api/teams/2');
    await expect(button(page, '팀 추가하기')).toBeVisible();
  });

  test('팀이 없으면 안내만 보여주고, 첫 팀을 만들면 목록이 나온다', async ({ page }) => {
    await mockApi(page, { teams: [], formations: [] });
    await page.reload();
    await expect(page.getByText('첫 팀을 만들어 보세요')).toBeVisible();
    await expect(page.getByRole('heading', { name: '내 팀' })).toBeHidden();
    await expect(page.getByText('다가오는 경기')).toBeHidden();
    await expect(button(page, '팀 추가하기')).toBeHidden();

    await button(page, '새 팀 만들기').click();
    await page.getByPlaceholder(/새 팀 이름/).fill('새로운팀');
    await button(page, '팀 생성').click();
    await expect(team(page, '새로운팀')).toBeVisible();
    await expect(page.getByText('첫 팀을 만들어 보세요')).toBeHidden();
    await expect(page.getByText('다가오는 경기가 없어요')).toBeVisible();
  });

  test('삭제를 취소하면 팀이 남는다', async ({ page }) => {
    await button(page, '편집').click();
    await button(page, '팀 다른팀 삭제').click();
    await button(page, '취소').click();

    await expect(team(page, '다른팀')).toBeVisible();
    expect(calls.filter((call) => call.startsWith('DELETE'))).toEqual([]);
  });
});

test('팀 개수 제한을 넘으면 서버가 알려준 이유를 창에 보여준다', async ({ page }) => {
  // 다른 기기에서 이미 팀을 만든 경우처럼, 화면의 목록이 서버보다 오래됐을 때입니다.
  const message = '팀은 최대 2개까지 생성할 수 있습니다.';
  await mockApi(page, { teams: TEAMS.slice(0, 1) });
  await page.route('**/api/teams', (route) =>
    route.request().method() === 'POST' ? route.fulfill({ status: 400, json: { status: 400, message } }) : route.fallback()
  );
  await page.goto('/#/teams');
  await button(page, '팀 추가하기').click();
  await page.getByPlaceholder(/새 팀 이름/).fill('세번째팀');
  await button(page, '팀 생성').click();
  await expect(page.getByRole('dialog').getByText(message)).toBeVisible();
});

test.describe('선수 관리', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#/teams/1/players');
    await expect(button(page, '전체 11')).toBeVisible();
  });

  const nameInput = (page) => page.getByPlaceholder(/선수 이름/);
  const numberInput = (page) => page.getByPlaceholder(/등번호 \(예/);

  test('선수를 등록한다', async ({ page }) => {
    await button(page, '추가').click();
    await button(page, 'FW').click();
    await nameInput(page).fill('손흥민');
    await numberInput(page).fill('77');
    await button(page, '등록').click();

    await expect(button(page, '전체 12')).toBeVisible();
    await expect(button(page, '손흥민 수정')).toBeVisible();
    await expect(page.getByText('등번호 77')).toBeVisible();
  });

  test('등록한 뒤 다시 열면 입력창이 비어 있다', async ({ page }) => {
    await button(page, '추가').click();
    await button(page, 'FW').click();
    await nameInput(page).fill('손흥민');
    await numberInput(page).fill('77');
    await button(page, '등록').click();
    await expect(button(page, '전체 12')).toBeVisible();

    await button(page, '추가').click();
    await expect(nameInput(page)).toHaveValue('');
    await expect(numberInput(page)).toHaveValue('');
  });

  test('포지션을 고르지 않으면 등록하지 않는다', async ({ page }) => {
    await button(page, '추가').click();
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
    await expect(page.getByText('등번호 88')).toBeVisible();
    await expect(button(page, '선수3 수정')).toBeHidden();
    expect(calls).toContain('PUT /api/teams/1/players/3');
  });

  test('선수를 삭제한다', async ({ page }) => {
    await button(page, '선수3 삭제').click();
    await button(page, '삭제').click();

    await expect(button(page, '전체 10')).toBeVisible();
    await expect(button(page, '선수3 수정')).toBeHidden();
    expect(calls).toContain('DELETE /api/teams/1/players/3');
  });

  test('선수가 없으면 안내와 추가 버튼을 보여주고, 마지막 선수를 지우면 다시 나온다', async ({ page }) => {
    await mockApi(page, { players: [] });
    await page.reload();
    await expect(page.getByText('선수를 등록해 주세요')).toBeVisible();
    await expect(button(page, '전체 0')).toBeVisible();
    await expect(button(page, '추가')).toBeHidden();

    await button(page, '선수 추가').click();
    await button(page, 'FW').click();
    await nameInput(page).fill('손흥민');
    await numberInput(page).fill('77');
    await button(page, '등록').click();
    await expect(button(page, '손흥민 수정')).toBeVisible();
    await expect(page.getByText('선수를 등록해 주세요')).toBeHidden();
    await expect(button(page, '추가')).toBeVisible();

    await button(page, '손흥민 삭제').click();
    await button(page, '삭제').click();
    await expect(page.getByText('선수를 등록해 주세요')).toBeVisible();
    await expect(button(page, '추가')).toBeHidden();
  });

  test('포지션별로 묶어 보여주고 필터와 검색으로 좁힌다', async ({ page }) => {
    const names = () => page.getByRole('button', { name: / 수정$/ });
    await expect(page.getByRole('heading', { name: '골키퍼 1' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '미드필더 10' })).toBeVisible();

    await button(page, 'GK 1').click();
    await expect(names()).toHaveCount(1);
    await expect(button(page, '선수1 수정')).toBeVisible();

    await button(page, '전체 11').click();
    const search = page.getByPlaceholder('이름, 등번호로 검색');
    await search.fill('7');
    await expect(names()).toHaveCount(1);
    await expect(button(page, '선수7 수정')).toBeVisible();

    await search.fill('없는 선수');
    await expect(page.getByText('조건에 맞는 선수가 없습니다.')).toBeVisible();
  });
});
