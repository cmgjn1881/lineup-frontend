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

  const openDelete = async (page) => {
    await team(page, '다른팀').click();
    await button(page, '다른팀 더보기').click();
    await button(page, '팀 삭제').click();
  };

  test('팀 화면에서 삭제하면 확인을 거쳐 홈으로 가고, 그 팀만 사라져 다시 추가할 수 있다', async ({ page }) => {
    await expect(button(page, '팀 추가하기')).toBeHidden();
    await expect(button(page, '편집')).toBeHidden(); // 홈에서는 삭제하지 않습니다.
    await openDelete(page);
    await expect(page.getByText("정말로 '다른팀' 팀을 삭제하시겠습니까?")).toBeVisible();
    expect(calls).not.toContain('DELETE /api/teams/2');
    await button(page, '삭제').click();

    await expect(page).toHaveURL(/#\/teams$/);
    await expect(team(page, 'FC테스트')).toBeVisible();
    await expect(team(page, '다른팀')).toBeHidden();
    await expect(team(page, 'FC테스트')).toBeVisible();
    expect(calls).toContain('DELETE /api/teams/2');
    await expect(button(page, '팀 추가하기')).toBeVisible();
    await page.goBack(); // 지운 팀의 화면은 방문 기록에 남지 않습니다.
    await expect(page).toHaveURL(/#\/teams$/);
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

  test('삭제를 취소하거나 실패하면 팀 화면에 그대로 남는다', async ({ page }) => {
    const title = page.getByRole('heading', { name: '다른팀' });
    await openDelete(page);
    await button(page, '취소').click();
    await expect(title).toBeVisible();
    expect(calls.filter((call) => call.startsWith('DELETE'))).toEqual([]);

    await page.route('**/api/teams/2', (route) => route.fulfill({ status: 500, json: { message: '서버 오류입니다.' } }));
    await button(page, '다른팀 더보기').click();
    await button(page, '팀 삭제').click();
    await button(page, '삭제').click();
    await expect(page.getByText('서버 오류입니다.')).toBeVisible();
    await expect(page.getByText('팀 삭제 중...')).toBeHidden();
    await expect(title).toBeVisible();
  });
});

test.describe('팀 이름 수정', () => {
  const nameInput = (page) => page.getByRole('dialog', { name: '팀 이름 수정' }).getByRole('textbox', { name: '팀 이름' });
  const openRename = async (page) => {
    await button(page, 'FC테스트 더보기').click();
    await button(page, '팀 이름 수정').click();
    await expect(nameInput(page)).toHaveValue('FC테스트');
  };

  test('바꾼 이름이 팀 화면과 다른 화면에 나오고, 새로고침해도 유지된다', async ({ page }) => {
    await page.goto('/#/teams');
    await page.locator('a[href="#/teams/1"]').click();
    await openRename(page);
    await expect(button(page, '저장')).toBeDisabled(); // 그대로이거나 비어 있으면 저장할 수 없습니다.
    await nameInput(page).fill('  ');
    await expect(button(page, '저장')).toBeDisabled();
    await nameInput(page).fill(' FC새이름 ');
    await button(page, '저장').click();

    const title = page.getByRole('heading', { name: 'FC새이름' });
    await expect(title).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(calls).toContain('PUT /api/teams/1');
    await page.reload();
    await expect(title).toBeVisible();

    await page.getByRole('link', { name: '새 라인업' }).click();
    await expect(page.getByRole('banner')).toContainText('FC새이름');
    await button(page, '뒤로 가기').click();
    await expect(title).toBeVisible();
    await button(page, '뒤로 가기').click(); // 이름을 바꿔도 방문 기록이 늘지 않아 바로 홈으로 갑니다.
    await expect(page.getByRole('link').filter({ hasText: 'FC새이름' })).toBeVisible();
  });

  test('주소로 바로 연 화면에서도 수정할 수 있고, 메뉴 바깥을 누르면 메뉴만 닫힌다', async ({ page }) => {
    await page.goto('/#/teams/1');
    await button(page, 'FC테스트 더보기').click();
    await expect(button(page, '팀 이름 수정')).toBeInViewport({ ratio: 1 });
    const box = await page.getByRole('link', { name: '새 라인업' }).boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(button(page, '팀 이름 수정')).toBeHidden();
    await expect(page).toHaveURL(/#\/teams\/1$/);

    await openRename(page);
    await nameInput(page).fill('FC새이름');
    await nameInput(page).press('Enter');
    await expect(page.getByRole('heading', { name: 'FC새이름' })).toBeVisible();
  });

  test('취소하면 그대로이고, 실패하면 서버가 알려준 이유를 창에 보여준다', async ({ page }) => {
    const message = '팀 이름은 100자 이하여야 합니다.';
    await page.route('**/api/teams/1', (route) =>
      route.request().method() === 'PUT' ? route.fulfill({ status: 400, json: { status: 400, message } }) : route.fallback()
    );
    await page.goto('/#/teams/1');
    await openRename(page);
    await nameInput(page).fill('FC새이름');
    await button(page, '저장').click();
    await expect(page.getByRole('dialog').getByText(message)).toBeVisible();

    await button(page, '취소').click();
    await expect(page.getByRole('heading', { name: 'FC테스트' })).toBeVisible();
    await openRename(page);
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

  const openMenu = (page, name) => button(page, `${name} 더보기`).click();
  const submit = (page, name) => page.getByRole('dialog').getByRole('button', { name, exact: true });
  const nameInput = (page) => page.getByRole('dialog').getByLabel('이름');
  const numberInput = (page) => page.getByRole('dialog').getByLabel('등번호');

  test('선수를 등록한다', async ({ page }) => {
    await button(page, '추가').click();
    await button(page, 'FW').click();
    await nameInput(page).fill('손흥민');
    await numberInput(page).fill('77');
    await submit(page, '추가').click();

    await expect(button(page, '전체 12')).toBeVisible();
    await expect(button(page, '손흥민 수정')).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(button(page, '손흥민 수정')).toContainText('77');
    await expect(button(page, '손흥민 수정')).toContainText('FW');
  });

  test('등록한 뒤 다시 열면 입력창이 비어 있다', async ({ page }) => {
    await button(page, '추가').click();
    await button(page, 'FW').click();
    await nameInput(page).fill('손흥민');
    await numberInput(page).fill('77');
    await submit(page, '추가').click();
    await expect(button(page, '전체 12')).toBeVisible();

    await button(page, '추가').click();
    await expect(nameInput(page)).toHaveValue('');
    await expect(numberInput(page)).toHaveValue('');
  });

  test('등번호부터 입력하고, 모두 올바르게 채워야 추가할 수 있다', async ({ page }) => {
    await button(page, '추가').click();
    await expect(numberInput(page)).toBeFocused();
    await numberInput(page).pressSequentially('0a');
    await expect(numberInput(page)).toHaveValue('0');
    await numberInput(page).press('Enter');
    await expect(nameInput(page)).toBeFocused();
    await nameInput(page).fill('손흥민');
    await submit(page, 'FW').click();
    await expect(submit(page, '추가')).toBeDisabled(); // 등번호는 1~99

    await numberInput(page).fill('77');
    await expect(submit(page, '추가')).toBeEnabled();
    await nameInput(page).fill('  ');
    await expect(submit(page, '추가')).toBeDisabled();
    expect(calls.filter((call) => call.startsWith('POST'))).toEqual([]);
  });

  test('서버가 거절하면 시트에 이유를 보여주고 입력한 내용을 남긴다', async ({ page }) => {
    const message = '이미 사용중인 등번호입니다.';
    await page.route('**/api/teams/1/players/3', (route) => route.fulfill({ status: 400, json: { status: 400, message } }));
    await button(page, '선수3 수정').click();
    await numberInput(page).fill('77'); // 다른 기기에서 방금 77번을 추가한 경우입니다.
    await submit(page, '저장').click();
    await expect(page.getByRole('dialog').getByRole('alert')).toHaveText(message);
    await expect(numberInput(page)).toHaveValue('77');
  });

  const cell = (page, name) => page.getByRole('dialog', { name: '등번호 선택' }).getByRole('button', { name, exact: true });

  test('다른 선수가 쓰는 등번호를 입력하면 바로 알려주고 저장을 막는다', async ({ page }) => {
    const message = page.getByText('선수7 선수가 쓰는 번호예요');
    await button(page, '선수3 수정').click();
    await expect(submit(page, '저장')).toBeEnabled(); // 자기 번호는 겹치지 않습니다.
    const getHeight = () => page.getByRole('dialog').evaluate((sheet) => sheet.offsetHeight);
    const before = await getHeight();
    await numberInput(page).fill('7');
    await expect(message).toBeVisible();
    await expect(submit(page, '저장')).toBeDisabled();
    expect(await getHeight()).toBe(before); // 안내가 나와도 시트는 움직이지 않습니다.
    await numberInput(page).fill('77');
    await expect(message).toBeHidden();
    await expect(submit(page, '저장')).toBeEnabled();
  });

  test('번호판에서 빈 번호를 골라 추가한다', async ({ page }) => {
    await button(page, '추가').click();
    await submit(page, 'FW').click();
    await submit(page, '번호판').click();
    await expect(cell(page, '7번, 선수7 선수')).toBeDisabled();
    await expect(cell(page, '7번, 선수7 선수')).toContainText('선수7');
    await cell(page, '99번').scrollIntoViewIfNeeded();
    await cell(page, '12번').click();

    await expect(numberInput(page)).toHaveValue('12');
    await expect(nameInput(page)).toBeFocused();
    await page.keyboard.type('손흥민');
    await submit(page, '추가').click(); // 먼저 고른 포지션도 남아 있습니다.
    await expect(button(page, '손흥민 수정')).toContainText('12');
  });

  test('수정할 때 번호판은 지금 번호를 고른 상태로 열리고, 뒤로 가면 그대로다', async ({ page }) => {
    await mockApi(page, {
      players: [
        { playerId: 1, name: '김오십', number: 50, position: 'MF' },
        { playerId: 2, name: '용병', position: 'MF', guest: true },
      ],
    });
    await page.reload();
    await button(page, '김오십 수정').click();
    await submit(page, '번호판').click();
    await expect(cell(page, '50번')).toBeInViewport({ ratio: 1 });
    await expect(cell(page, '50번')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('dialog').getByRole('button', { name: /선수$/ })).toHaveCount(0); // 용병은 번호가 없습니다.
    await button(page, '이전 화면으로 돌아가기').click();
    await expect(numberInput(page)).toHaveValue('50');

    await submit(page, '번호판').click();
    await cell(page, '51번').click();
    await expect(numberInput(page)).toHaveValue('51');
    await expect(nameInput(page)).not.toBeFocused(); // 이름이 있으면 키보드를 올리지 않습니다.
    await submit(page, '저장').click();
    await expect(button(page, '김오십 수정')).toContainText('51');
  });

  test('선수 목록을 불러오지 못했으면 번호판 없이 직접 입력한다', async ({ page }) => {
    await page.route('**/api/teams/1/players', (route) =>
      route.request().method() === 'GET' ? route.fulfill({ status: 500, json: {} }) : route.fallback()
    );
    await page.reload();
    await button(page, '추가').click();
    await expect(numberInput(page)).toBeVisible();
    await expect(submit(page, '번호판')).toHaveCount(0);
  });

  test('등번호가 없는 용병은 이름과 포지션만 수정한다', async ({ page }) => {
    await mockApi(page, { players: [{ playerId: 5, name: '용병', number: null, position: 'MF', guest: true }] });
    await page.reload();
    await button(page, '용병 수정').click();
    await expect(numberInput(page)).toHaveCount(0);
    await nameInput(page).fill('김용병');
    const request = page.waitForRequest((r) => r.method() === 'PUT');
    await submit(page, '저장').click();
    expect((await request).postDataJSON()).toEqual({ name: '김용병', position: 'MF' });
    await expect(button(page, '김용병 수정')).toBeVisible();
  });

  test('용병을 체크하면 등번호 없이 추가하고, 용병끼리 따로 모아 보여준다', async ({ page }) => {
    const guest = page.getByRole('dialog').getByRole('checkbox', { name: '용병' });
    await button(page, '추가').click();
    await numberInput(page).fill('77');
    await guest.check();
    await expect(numberInput(page)).toHaveCount(0);
    await expect(nameInput(page)).toBeFocused();
    // 다시 풀면 입력한 등번호가 남아 있습니다.
    await guest.uncheck();
    await expect(numberInput(page)).toBeFocused();
    await expect(numberInput(page)).toHaveValue('77');

    await guest.check();
    await nameInput(page).fill('신재원');
    await expect(submit(page, '추가')).toBeDisabled();
    await submit(page, 'GK').click();
    const request = page.waitForRequest((r) => r.method() === 'POST');
    await submit(page, '추가').click();
    expect((await request).postDataJSON()).toEqual({ name: '신재원', position: 'GK', guest: true });

    await expect(page.getByRole('heading', { name: '용병 1' })).toBeVisible();
    await expect(button(page, 'GK 1')).toBeVisible(); // 포지션 필터에는 세지 않습니다.
    await expect(button(page, '전체 12')).toBeVisible();
    await button(page, '용병 1').click();
    await expect(page.getByRole('button', { name: / 수정$/ })).toHaveCount(1);

    await button(page, '신재원 수정').click();
    await expect(page.getByRole('dialog', { name: '용병 수정' })).toBeVisible();
    await expect(guest).toHaveCount(0); // 수정할 때는 용병 여부를 바꿀 수 없습니다.
  });

  test('용병이 10명이면 서버가 알려준 이유를 시트에 보여준다', async ({ page }) => {
    const players = Array.from({ length: 10 }, (_, i) => ({ playerId: i + 1, name: `용병${i + 1}`, position: 'MF', guest: true }));
    await mockApi(page, { players });
    await page.reload();
    await button(page, '추가').click();
    await page.getByRole('dialog').getByRole('checkbox', { name: '용병' }).check();
    await nameInput(page).fill('신재원');
    await submit(page, 'MF').click();
    await submit(page, '추가').click();
    await expect(page.getByRole('dialog').getByRole('alert')).toHaveText('용병은 팀당 최대 10명까지 추가할 수 있습니다.');
  });

  test('키보드가 화면을 가리면 시트가 그 위로 올라간다', async ({ page }) => {
    await button(page, '추가').click();
    const { height } = page.viewportSize();
    const bottomOf = async () => {
      const box = await page.getByRole('dialog').boundingBox();
      return Math.round(box.y + box.height);
    };
    await expect.poll(bottomOf).toBe(height);
    await page.evaluate(() => {
      const keyboard = window.innerHeight - 300;
      Object.defineProperty(window.visualViewport, 'height', { value: keyboard, configurable: true });
      window.visualViewport.dispatchEvent(new Event('resize'));
    });
    await expect.poll(bottomOf).toBe(height - 300);
    await expect(submit(page, '추가')).toBeInViewport({ ratio: 1 });

    // iPhone SE의 Safari에서도 추가 버튼까지 키보드 위에 보입니다.
    await page.setViewportSize({ width: 375, height: 553 });
    await page.evaluate(() => {
      Object.defineProperty(window.visualViewport, 'height', { value: window.innerHeight - 260, configurable: true });
      window.visualViewport.dispatchEvent(new Event('resize'));
    });
    await expect.poll(bottomOf).toBe(553 - 260);
    const box = await submit(page, '추가').boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(553 - 260);
  });

  test('점 세 개를 누르면 메뉴가 나오고, 바깥을 누르거나 Esc로 닫는다', async ({ page }) => {
    const edit = button(page, '수정');
    await openMenu(page, '선수3');
    await expect(edit).toBeInViewport({ ratio: 1 });
    await expect(button(page, '삭제')).toBeInViewport({ ratio: 1 });
    await page.mouse.click(100, 400);
    await expect(edit).toBeHidden();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // 화면 맨 아래 선수의 메뉴도 잘리지 않습니다.
    await openMenu(page, '선수11');
    await expect(button(page, '삭제')).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(edit).toBeHidden();

    await openMenu(page, '선수3');
    await edit.click();
    await expect(nameInput(page)).toHaveValue('선수3');
  });

  test('기존 정보를 불러와 선수를 수정한다', async ({ page }) => {
    await button(page, '선수3 수정').click();
    await expect(nameInput(page)).toHaveValue('선수3');
    await expect(numberInput(page)).toHaveValue('3');

    await nameInput(page).fill('이강인');
    await numberInput(page).fill('88');
    await submit(page, '저장').click();

    await expect(button(page, '이강인 수정')).toBeVisible();
    await expect(button(page, '이강인 수정')).toContainText('88');
    await expect(button(page, '선수3 수정')).toBeHidden();
    expect(calls).toContain('PUT /api/teams/1/players/3');
  });

  test('선수를 삭제한다', async ({ page }) => {
    await openMenu(page, '선수3');
    await button(page, '삭제').click();
    await page.getByRole('dialog').getByRole('button', { name: '삭제' }).click();

    await expect(button(page, '전체 10')).toBeVisible();
    await expect(button(page, '선수3 수정')).toBeHidden();
    expect(calls).toContain('DELETE /api/teams/1/players');
  });

  test.describe('여러 명 삭제', () => {
    const checkbox = (page, name) => page.getByRole('checkbox', { name: `${name} 선택`, exact: true });
    const checked = (page) => page.getByRole('checkbox', { checked: true });
    const row = (page, name) => page.getByText(name, { exact: true });
    const confirm = (page, name) => page.getByRole('dialog').getByRole('button', { name });
    const deletes = () => calls.filter((call) => call.startsWith('DELETE'));

    test.beforeEach(({ page }) => button(page, '선택').click());

    test('선택 버튼은 헤더의 추가 왼쪽에 있고, 고르는 중에는 모두 선택과 취소로 바뀐다', async ({ page }) => {
      const headerButtons = page.locator('header').getByRole('button');
      await page.setViewportSize({ width: 320, height: 553 });
      await expect(headerButtons).toHaveText(['', '모두 선택', '취소']); // 첫 번째는 뒤로 가기
      await button(page, '취소').click();
      await expect(headerButtons).toHaveText(['', '선택', '추가']);

      // 검색 결과가 없으면 고를 선수도 없습니다.
      await page.getByPlaceholder('이름, 등번호로 검색').fill('없는 선수');
      await expect(button(page, '선택')).toBeDisabled();
      await expect(button(page, '추가')).toBeEnabled();
    });

    test('고른 선수를 확인을 거쳐 한 번의 요청으로 삭제한다', async ({ page }) => {
      await expect(button(page, '삭제할 선수를 선택하세요')).toBeDisabled();
      await expect(button(page, '선수3 더보기')).toBeHidden();
      for (const name of ['선수2', '선수3', '선수4', '선수5', '선수6']) await row(page, name).click();
      await row(page, '선수6').click();
      await expect(checkbox(page, '선수6')).not.toBeChecked();
      await expect(page.getByRole('dialog')).toHaveCount(0); // 고르는 중에는 수정 시트가 열리지 않습니다.

      await button(page, '4명 삭제').click();
      await expect(page.getByRole('dialog')).toContainText('선수2, 선수3, 선수4 외 1명 선수를 삭제할까요?');
      expect(deletes()).toEqual([]);
      const request = page.waitForRequest((r) => r.method() === 'DELETE');
      await confirm(page, '삭제').click();
      expect(new URL((await request).url()).searchParams.get('ids')).toBe('2,3,4,5');

      await expect(page.getByText('선수 4명을 삭제했습니다.')).toBeVisible();
      await expect(button(page, '전체 7')).toBeVisible();
      await expect(page.getByRole('checkbox')).toHaveCount(0);
      await expect(button(page, '추가')).toBeVisible();
      expect(deletes()).toHaveLength(1);
    });

    test('모두 선택은 보이는 선수에게만 적용되고, 필터를 바꿔도 고른 선수는 남는다', async ({ page }) => {
      await row(page, '선수2').click();
      await button(page, 'GK 1').click();
      await expect(checked(page)).toHaveCount(0);
      await button(page, '모두 선택').click();
      await expect(button(page, '2명 삭제')).toBeVisible();
      await button(page, '모두 해제').click();
      await expect(button(page, '1명 삭제')).toBeVisible();

      await button(page, '전체 11').click();
      await expect(checked(page)).toHaveCount(1);
      await button(page, '모두 선택').click();
      await expect(checked(page)).toHaveCount(11);

      await button(page, '취소').click();
      await button(page, '선택').click();
      await expect(checked(page)).toHaveCount(0);
      expect(deletes()).toEqual([]);
    });

    test('모두 삭제하면 선수가 없을 때의 안내가 나온다', async ({ page }) => {
      await button(page, '모두 선택').click();
      await button(page, '11명 삭제').click();
      await confirm(page, '삭제').click();
      await expect(page.getByText('선수를 등록해 주세요')).toBeVisible();
      await expect(button(page, '선택')).toBeHidden();
      await expect(button(page, '삭제할 선수를 선택하세요')).toBeHidden();
    });

    test('목록을 내린 상태에서도 삭제하는 동안의 안내가 화면을 덮는다', async ({ page }) => {
      let finish;
      await page.route('**/api/teams/1/players?*', async (route) => {
        await new Promise((resolve) => (finish = resolve));
        return route.fallback();
      });
      await page.setViewportSize({ width: 430, height: 500 });
      await row(page, '선수11').click();
      expect(await page.locator('main').evaluate((main) => main.scrollTop)).toBeGreaterThan(0);
      await button(page, '1명 삭제').click();
      await confirm(page, '삭제').click();
      const overlay = page.getByRole('status').filter({ hasText: '선수 삭제 중...' });
      expect(await overlay.boundingBox()).toEqual({ x: 0, y: 56, width: 430, height: 444 });
      await expect.poll(() => !!finish).toBe(true);
      finish();
      await expect(overlay).toBeHidden();
    });

    test('실패하면 이유를 알리고 고른 선수를 그대로 둔다', async ({ page }) => {
      const message = '존재하지 않거나 삭제할 권한이 없는 선수가 있습니다: [3]';
      await page.route('**/api/teams/1/players?*', (route) => route.fulfill({ status: 400, json: { status: 400, message } }));
      await row(page, '선수2').click();
      await row(page, '선수3').click();
      await button(page, '2명 삭제').click();
      await confirm(page, '삭제').click();
      await expect(page.getByText(message)).toBeVisible();
      await expect(button(page, '전체 11')).toBeVisible();
      await expect(button(page, '2명 삭제')).toBeEnabled();
    });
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
    await submit(page, '추가').click();
    await expect(button(page, '손흥민 수정')).toBeVisible();
    await expect(page.getByText('선수를 등록해 주세요')).toBeHidden();
    await expect(button(page, '추가')).toBeVisible();

    await openMenu(page, '손흥민');
    await button(page, '삭제').click();
    await page.getByRole('dialog').getByRole('button', { name: '삭제' }).click();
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
