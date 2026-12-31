import { test, expect } from '@playwright/test';
import { PLAYERS, SAVED_FORMATION, button, dragIcon, getSlots, icons, loadSavedFormation, login, mockApi, openFormation, quarterTab, swipe } from './helpers';

const CDM = 6;

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await login(page);
  await openFormation(page);
});

const list = (page) => page.getByRole('region', { name: '배정되지 않은 선수' });
const player = (page, name) => list(page).getByRole('button', { name: new RegExp(`${name} `) });

test('선수를 고르고 자리를 누르면 배정되고 목록에서 빠진다', async ({ page }) => {
  await expect(list(page).getByText('11명')).toBeVisible();
  await player(page, '선수7').click();
  await expect(page.getByText('선수7 선수를 넣을 자리를 눌러주세요')).toBeVisible();

  await icons(page).nth(CDM).click();
  await expect(icons(page).nth(CDM)).toContainText('선수7');
  await expect(list(page).getByText('10명')).toBeVisible();
  await expect(player(page, '선수7')).toBeHidden();
  await expect(quarterTab(page, 1)).toContainText('1명');
});

test('이미 배정된 자리를 누르면 교체되고, 빠진 선수가 목록으로 돌아온다', async ({ page }) => {
  await player(page, '선수7').click();
  await icons(page).nth(CDM).click();
  await player(page, '선수8').click();
  await icons(page).nth(CDM).click();

  await expect(icons(page).nth(CDM)).toContainText('선수8');
  await expect(player(page, '선수7')).toBeVisible();
  await expect(button(page, '내리기')).toBeHidden();
});

test.describe('빈 자리를 누르면', () => {
  const hint = (page, position) => page.getByText(`${position} 자리에 넣을 선수를 아래에서 눌러주세요`);

  test('창 없이 아래 목록에서 골라 넣고, 다음 빈 자리로 넘어간다', async ({ page }) => {
    await icons(page).first().click();
    await expect(hint(page, 'GK')).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(button(page, '내리기')).toBeHidden();
    // 포지션이 같은 선수가 먼저 나옵니다.
    await expect(list(page).getByRole('button', { name: /선수\d+ / }).first()).toContainText('선수1');

    for (let number = 1; number <= 11; number++) await player(page, `선수${number}`).click();
    await expect(quarterTab(page, 1)).toContainText('11명');
    await expect(icons(page).nth(CDM)).toContainText('선수7');
    await expect(page.getByText(/드래그로 위치 이동/)).toBeVisible();
  });

  test('다시 누르면 선택이 풀리고, 다른 자리를 누르면 그 자리로 옮겨간다', async ({ page }) => {
    await icons(page).nth(CDM).click();
    await icons(page).first().click();
    await expect(hint(page, 'GK')).toBeVisible();
    await icons(page).first().click();
    await expect(hint(page, 'GK')).toBeHidden();
    await expect(quarterTab(page, 1)).toContainText('0명');
  });
});

test.describe('배정된 선수를 누르면', () => {
  test.beforeEach(async ({ page }) => {
    await player(page, '선수7').click();
    await icons(page).nth(CDM).click();
    await icons(page).nth(CDM).click();
    await expect(page.getByText('선수7 선수와 바꿀 선수를 아래에서 눌러주세요')).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('아래 목록의 선수와 바로 바꾼다', async ({ page }) => {
    await player(page, '선수8').click();
    await expect(icons(page).nth(CDM)).toContainText('선수8');
    await expect(player(page, '선수7')).toBeVisible();
    await expect(button(page, '내리기')).toBeHidden();
  });

  test('내리기로 자리에서 뺀다', async ({ page }) => {
    await button(page, '내리기').click();
    await expect(icons(page).nth(CDM)).toContainText('PLAYER');
    await expect(list(page).getByText('11명')).toBeVisible();
    await expect(button(page, '내리기')).toBeHidden();
  });

  test('다시 누르거나 잔디를 누르거나 쿼터를 바꾸면 선택이 풀린다', async ({ page }) => {
    const pitch = await page.locator('.bg-grass-a').first().boundingBox();
    const cancels = [
      () => icons(page).nth(CDM).click(),
      () => page.mouse.click(pitch.x + pitch.width / 2, pitch.y + pitch.height * 0.3),
      () => quarterTab(page, 2).click(),
    ];
    for (const cancel of cancels) {
      await expect(button(page, '내리기')).toBeVisible();
      await cancel();
      await expect(button(page, '내리기')).toBeHidden();
      await quarterTab(page, 1).click();
      await icons(page).nth(CDM).click();
    }
  });
});

test('고른 선수를 다시 누르거나 쿼터를 바꾸면 선택이 풀린다', async ({ page }) => {
  await player(page, '선수7').click();
  await player(page, '선수7').click();
  await expect(player(page, '선수7')).toHaveAttribute('aria-pressed', 'false');

  await player(page, '선수7').click();
  await quarterTab(page, 2).click();
  await expect(player(page, '선수7')).toHaveAttribute('aria-pressed', 'false');
});

test('쿼터마다 배정되지 않은 선수를 따로 보여준다', async ({ page }) => {
  await loadSavedFormation(page);
  await expect(list(page).getByText('모든 선수가 이 쿼터에 배정됐어요.')).toBeVisible();
  await quarterTab(page, 2).click();
  await expect(list(page).getByText('11명')).toBeVisible();
});

test('용병은 어디에서나 등번호 대신 조끼로 표시한다', async ({ page }) => {
  const vests = (scope) => scope.getByRole('img', { name: '용병', exact: true });
  const players = PLAYERS.map((p) => (p.playerId === 7 ? { ...p, number: undefined, guest: true } : p));
  const placements = SAVED_FORMATION.placements.map((p) =>
    p.playerId === 7 ? { ...p, playerBackNumber: undefined, playerGuest: true } : p
  );
  await mockApi(page, { players, formations: [{ ...SAVED_FORMATION, placements }] });
  await page.reload();

  // 새로 배정한 자리
  await expect(vests(player(page, '선수7'))).toHaveCount(1);
  await player(page, '선수7').click();
  await icons(page).nth(CDM).click();
  await expect(vests(icons(page).nth(CDM))).toHaveCount(1);
  await expect(icons(page).nth(CDM)).not.toContainText('+');
  await icons(page).nth(CDM).click();
  await button(page, '내리기').click();
  await expect(vests(icons(page).nth(CDM))).toHaveCount(0);

  // 저장된 포메이션, 출전 현황, 공유 카드
  await page.goto('/#/teams/1/formation/7');
  await expect(vests(icons(page).nth(CDM))).toHaveCount(1);
  await button(page, '출전 현황').click();
  await expect(vests(page.getByRole('dialog', { name: '출전 현황' }))).toHaveCount(1);
  await page.keyboard.press('Escape');
  await button(page, '포메이션 공유').click();
  await expect(vests(page.getByRole('dialog', { name: '라인업 공유' })).first()).toBeVisible();
});

test('배정되지 않은 선수는 GK, DF, MF, FW 순으로 나온다', async ({ page }) => {
  const positions = ['FW', 'MF', 'GK', 'DF', 'FW', 'DF'];
  await mockApi(page, { players: positions.map((position, i) => ({ playerId: i + 1, name: `선수${i + 1}`, number: i + 1, position })) });
  await page.reload();
  const names = () => list(page).getByRole('button', { name: /선수\d+ / }).allTextContents().then((texts) => texts.map((text) => text.match(/선수(\d)/)[1]));
  await expect.poll(names).toEqual(['3', '4', '6', '2', '1', '5']);

  // 자리를 고르면 그 자리에 맞는 선수가 먼저 오고, 나머지는 같은 순서입니다.
  await icons(page).nth(CDM).click();
  await expect.poll(names).toEqual(['2', '3', '4', '6', '1', '5']);
});

test('출전 현황의 평균과 최소는 골키퍼를 포함해 한 쿼터라도 뛰는 선수로만 계산한다', async ({ page }) => {
  const stats = page.getByRole('dialog', { name: '출전 현황' }).getByText(/^평균/).locator('..');
  await button(page, '출전 현황').click();
  await expect(stats).toHaveText('평균 0.0쿼터최소 0최대 0');
  await page.keyboard.press('Escape');

  // 11명 중 3명만 뛰고, 골키퍼(선수1)는 두 쿼터를 뜁니다.
  const assign = async (name, slot) => {
    await player(page, name).click();
    await icons(page).nth(slot).click();
  };
  await assign('선수7', CDM);
  await assign('선수8', CDM + 1);
  await assign('선수1', 0);
  await quarterTab(page, 2).click();
  await assign('선수1', 0);
  await button(page, '출전 현황').click();
  await expect(stats).toHaveText('평균 1.3쿼터최소 1최대 2');

  // 많이 뛴 선수가 위에 오고, 같으면 등번호 순서입니다.
  const rows = page.getByRole('dialog', { name: '출전 현황' }).getByRole('listitem');
  for (const [index, name] of ['선수1', '선수7', '선수8', '선수2'].entries()) await expect(rows.nth(index)).toContainText(name);
});

test('출전 현황에 선수별 출전 쿼터를 보여준다', async ({ page }) => {
  await player(page, '선수7').click();
  await icons(page).nth(CDM).click();
  await button(page, '출전 현황').click();

  const sheet = page.getByRole('dialog', { name: '출전 현황' });
  const row = sheet.getByRole('listitem').filter({ hasText: '선수7' });
  await expect(row.getByRole('img', { name: '1쿼터 출전' })).toBeVisible();
  await expect(row.getByRole('img', { name: '2쿼터 미출전' })).toBeVisible();
  // 많이 뛴 선수가 위에 오므로 한 쿼터를 뛴 선수7이 처음입니다.
  await expect(sheet.getByRole('listitem').first()).toContainText('선수7');

  await expect(button(page, '닫기')).toBeHidden();
  await page.mouse.click(200, 30);
  await expect(sheet).toBeHidden();
});

test.describe('화면 크기', () => {
  const scrollArea = (page) => page.locator('.overflow-y-auto', { has: icons(page).first() }).last();
  const hiddenHeight = (page) => scrollArea(page).evaluate((el) => el.scrollHeight - el.clientHeight);

  // 아이폰 14, 아이폰 SE(앱, Safari), 가장 작은 아이폰 SE 1세대
  for (const [width, height] of [[390, 844], [375, 667], [375, 553], [320, 568]]) {
    test(`스크롤 없이 경기장이 남는 공간을 채운다 (${width}x${height})`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await loadSavedFormation(page);
      await expect.poll(() => hiddenHeight(page)).toBe(0);

      const gap = await scrollArea(page).evaluate((area) => {
        const pitch = area.querySelector('.bg-grass-a').getBoundingClientRect();
        return { bottom: area.getBoundingClientRect().bottom - pitch.bottom, side: pitch.left };
      });
      expect(gap.side).toBeLessThan(20);
      expect(gap.bottom).toBeLessThan(12);
      await expect(button(page, '포메이션 저장하기')).toBeInViewport({ ratio: 1 });
    });
  }

  // 757px까지는 바텀 시트, 758px부터는 한 화면에 목록까지 표시합니다. 어느 쪽이든 자리 이름이 보여야 합니다.
  for (const [height, isSheet] of [[758, false], [757, true], [667, true], [553, true]]) {
    test(`높이 ${height}px에서는 선수 목록을 ${isSheet ? '바텀 시트로' : '한 화면에'} 표시한다`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height });
      await expect(list(page)).toBeVisible({ visible: !isSheet });
      await expect.poll(() => hiddenHeight(page)).toBe(0);
      await expect(icons(page).nth(CDM).getByText('CDM')).toBeInViewport({ ratio: 1 });
      await expect(icons(page).first().getByText('GK')).toBeInViewport({ ratio: 1 });

      await icons(page).nth(CDM).click();
      await expect(page.getByRole('dialog', { name: 'CDM', exact: true })).toBeVisible({ visible: isSheet });
    });
  }

  test('낮은 화면에서도 최전방 구역까지 드래그할 수 있고, 시트는 뜨지 않는다', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 553 });
    const box = await page.locator('.bg-grass-a').first().boundingBox();
    await dragIcon(page, CDM, { x: box.x + box.width / 2, y: box.y + 4 });
    await expect.poll(async () => (await getSlots(page))[CDM].position).toBe('ST');
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  for (const [width, height] of [[390, 844], [375, 667], [375, 553]]) {
    test(`골키퍼의 출전 쿼터가 경기장 안에 보인다 (${width}x${height})`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await loadSavedFormation(page);
      const goalkeeper = icons(page).first();
      await expect(goalkeeper).toContainText('선수1');

      const gap = await goalkeeper.getByRole('img', { name: '1쿼터 출전' }).evaluate((bars) => {
        const pitch = bars.closest('.overflow-hidden.bg-grass-a');
        return pitch.getBoundingClientRect().bottom - bars.getBoundingClientRect().bottom;
      });
      expect(gap).toBeGreaterThan(2);
    });
  }
});

test.describe('낮은 화면의 바텀 시트', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  const sheet = (page) => page.getByRole('dialog');
  const option = (page, name) => sheet(page).getByRole('button', { name: new RegExp(`${name} `) });

  test('빈 자리를 채우면 다음 빈 자리로 넘어가고, 다 채우면 닫힌다', async ({ page }) => {
    await icons(page).first().click();
    await expect(sheet(page).getByRole('heading')).toHaveText('GK');
    // 포지션이 같은 선수가 먼저 나옵니다.
    await expect(sheet(page).getByRole('button', { name: /선수\d+ / }).first()).toContainText('선수1');

    for (let number = 1; number <= 11; number++) await option(page, `선수${number}`).click();
    await expect(sheet(page)).toBeHidden();
    await expect(quarterTab(page, 1)).toContainText('11명');
    await expect(icons(page).nth(CDM)).toContainText('선수7');
  });

  test('배정된 선수를 교체하거나 내린다', async ({ page }) => {
    await icons(page).nth(CDM).click();
    await option(page, '선수7').click();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();

    await icons(page).nth(CDM).click();
    await expect(sheet(page).getByRole('heading')).toHaveText('CDM · 선수7');
    await option(page, '선수8').click();
    await expect(sheet(page)).toBeHidden();
    await expect(icons(page).nth(CDM)).toContainText('선수8');

    await icons(page).nth(CDM).click();
    await button(page, '내리기').click();
    await expect(sheet(page)).toBeHidden();
    await expect(icons(page).nth(CDM)).toContainText('PLAYER');
    await expect(quarterTab(page, 1)).toContainText('0명');
  });

  test('바깥을 누르면 닫히고, 출전 현황은 아래 버튼으로 연다', async ({ page }) => {
    await icons(page).nth(CDM).click();
    await page.mouse.click(180, 30);
    await expect(sheet(page)).toBeHidden();
    await button(page, '출전 현황').click();
    await expect(page.getByRole('dialog', { name: '출전 현황' })).toBeVisible();
  });
});

test.describe('바텀 시트를 끌어서 닫기', () => {
  test.use({ viewport: { width: 375, height: 667 }, hasTouch: true });

  const sheet = (page) => page.getByRole('dialog', { name: '출전 현황' });

  test.beforeEach(async ({ page }) => {
    await button(page, '출전 현황').click();
    // 올라오는 효과가 끝난 뒤의 위치에서 시작합니다.
    await sheet(page).evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)));
  });

  const titlePoint = async (page) => {
    const box = await sheet(page).getByRole('heading').boundingBox();
    return { x: 100, y: box.y + box.height / 2 };
  };

  test('제목을 아래로 끌면 닫힌다', async ({ page }) => {
    await swipe(page, await titlePoint(page), 160);
    await expect(sheet(page)).toBeHidden();
  });

  test('조금만 끌면 제자리로 돌아온다', async ({ page }) => {
    const before = await sheet(page).boundingBox();
    await swipe(page, await titlePoint(page), 40);
    await expect.poll(async () => (await sheet(page).boundingBox()).y).toBe(before.y);
  });

  test('목록에서는 스크롤이 먼저이고, 맨 위에서 끌면 닫힌다', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 480 });
    const rows = sheet(page).getByRole('list');
    const box = await rows.boundingBox();
    const point = { x: 150, y: box.y + box.height / 2 };
    const scrollTop = () => rows.evaluate((element) => element.scrollTop);

    await swipe(page, point, -100);
    await expect.poll(scrollTop).toBeGreaterThan(40);
    await swipe(page, point, 100);
    await expect(sheet(page)).toBeVisible();

    await rows.evaluate((element) => element.scrollTo(0, 0));
    await swipe(page, point, 160);
    await expect(sheet(page)).toBeHidden();
  });

  test('마우스로도 제목을 끌어 닫는다', async ({ page }) => {
    const from = await titlePoint(page);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, from.y + 150, { steps: 8 });
    await page.mouse.up();
    await expect(sheet(page)).toBeHidden();
  });
});

test.describe('배정했던 선수를 삭제한 라인업', () => {
  // 선수를 삭제하면 서버의 배치에서도 빠집니다.
  const openWithout = async (page, ...playerIds) => {
    const placements = SAVED_FORMATION.placements.filter(({ playerId }) => !playerIds.includes(playerId));
    await mockApi(page, { formations: [{ ...SAVED_FORMATION, placements }] });
    await page.goto('/#/teams/1/formation/7');
    await expect(page.getByText('저장된 전술')).toBeVisible();
    await expect(icons(page)).toHaveCount(11);
  };

  test('빠진 자리를 빈 자리로 보여주고, 다른 선수를 넣어 저장할 수 있다', async ({ page }) => {
    await openWithout(page, 7);
    await expect(quarterTab(page, 1)).toContainText('10명');
    const slots = await getSlots(page);
    expect(slots.at(-1)).toMatchObject({ position: 'CDM', left: '50%' });

    await icons(page).last().click();
    await player(page, '선수7').click();
    await expect(quarterTab(page, 1)).toContainText('11명');
    await button(page, '포메이션 저장하기').click();
    await button(page, '저장').click();
    await expect(page.getByText(/성공적으로 수정되었습니다/)).toBeVisible();
  });

  test('열기만 하면 나갈 때 경고하지 않는다', async ({ page }) => {
    await openWithout(page, 7);
    await page.evaluate(() => (window.location.hash = '#/teams/1'));
    await expect(page.getByRole('heading', { name: 'FC테스트' })).toBeVisible();
  });

  test('골키퍼가 빠지면 골키퍼 자리를, 모두 빠지면 기본 배치를 보여준다', async ({ page }) => {
    await openWithout(page, 1, 9);
    expect((await getSlots(page)).slice(-2).map(({ position }) => position).sort()).toEqual(['GK', 'RW']);

    await page.goto('/#/teams/1');
    await openWithout(page, ...PLAYERS.map(({ playerId }) => playerId));
    await expect(quarterTab(page, 1)).toContainText('0명');
  });
});

test.describe('선수 목록을 불러오지 못하면', () => {
  const failPlayers = async (page) => {
    const state = { isDown: true };
    await page.route(
      (url) => url.pathname.endsWith('/players'),
      (route) => (state.isDown ? route.fulfill({ status: 500, json: {} }) : route.fallback())
    );
    await page.reload();
    return state;
  };

  test('모두 배정된 것처럼 보이지 않고, 다시 시도할 수 있다', async ({ page }) => {
    const state = await failPlayers(page);
    await expect(list(page).getByRole('alert')).toContainText('선수 목록을 불러오지 못했어요');
    await expect(page.getByText('모든 선수가 이 쿼터에 배정됐어요.')).toBeHidden();

    await button(page, '출전 현황').click();
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText('선수 목록을 불러오지 못했어요');

    state.isDown = false;
    await page.getByRole('dialog').getByRole('button', { name: '다시 시도' }).click();
    await expect(page.getByRole('dialog')).toContainText('선수11');
    await expect(list(page).getByText('11명')).toBeVisible();
  });

  test('낮은 화면의 선수 배정 시트에서도 다시 시도할 수 있다', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 553 });
    const state = await failPlayers(page);
    await icons(page).nth(CDM).click();
    await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();

    state.isDown = false;
    await page.getByRole('dialog').getByRole('button', { name: '다시 시도' }).click();
    await expect(page.getByRole('dialog').getByRole('button', { name: /선수7/ })).toBeVisible();
  });
});
