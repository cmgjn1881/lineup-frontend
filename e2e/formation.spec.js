import { test, expect } from '@playwright/test';
import {
  button, closeSaveSheet, dragIcon, expectLeaveWarning, expectLeavesFreely, getSlots, iconCenter, icons, loadSavedFormation, login,
  mockApi, openFormation, quarterTab, fillQuarter,
} from './helpers';

// getSlots/icons의 순서: 5 = RCM, 6 = CDM, 7 = LCM
const RCM = 5;
const CDM = 6;
const LCM = 7;

// 배정된 선수를 선택하면 나오는 안내. 모두 배정된 상태라 바꿀 선수는 없습니다.
const swapHint = '선수7 선수를 선택했어요';
// 빈 자리를 선택하면 나오는 안내
const emptySlotHint = /자리에 넣을 선수를 아래에서 눌러주세요/;

let calls;

test.beforeEach(async ({ page }) => {
  calls = await mockApi(page);
  await login(page);
  await openFormation(page);
});

const saveAs = async (page, name) => {
  await button(page, '포메이션 저장하기').click();
  await page.getByPlaceholder('예: 공격형 4-3-3').fill(name);
  await button(page, '저장').click();
  await expect(page.getByText(new RegExp(`"${name}".*성공적으로 (저장|수정)되었습니다`))).toBeVisible();
};

test.describe('선수 탭과 드래그', () => {
  test('빈 자리를 탭하면 위치는 그대로이고 그 자리가 선택된다', async ({ page }) => {
    const before = await getSlots(page);
    // 아이콘 가장자리를 눌러도 움직이지 않아야 합니다.
    const box = await icons(page).nth(RCM).boundingBox();
    await page.mouse.click(box.x + 4, box.y + box.height - 6);

    await expect(page.getByText(emptySlotHint)).toBeVisible();
    expect(await getSlots(page)).toEqual(before);
  });

  test('빈 자리를 드래그하면 위치만 바뀐다', async ({ page }) => {
    const from = await iconCenter(page, CDM);
    await dragIcon(page, CDM, { x: from.x, y: from.y - 90 });

    await expect.poll(async () => (await getSlots(page))[CDM].position).toBe('CM');
    await expect(page.getByText(emptySlotHint)).toBeHidden();
  });

  test('배정된 선수를 드래그하면 선택되지 않고, 탭하면 선택된다', async ({ page }) => {
    await loadSavedFormation(page);
    const from = await iconCenter(page, CDM);
    await dragIcon(page, CDM, { x: from.x, y: from.y - 90 });

    await expect.poll(async () => (await getSlots(page))[CDM].position).toBe('CM');
    await expect(page.getByText(swapHint)).toBeHidden();

    await icons(page).nth(CDM).click();
    await expect(page.getByText(swapHint)).toBeVisible();
  });

  test('다른 선수 위로 드래그하면 자리를 바꾼다', async ({ page }) => {
    await loadSavedFormation(page);
    await dragIcon(page, RCM, await iconCenter(page, LCM));

    await expect.poll(async () => (await getSlots(page))[RCM].position).toBe('LCM');
    expect((await getSlots(page))[LCM].position).toBe('RCM');
    await expect(page.getByText(swapHint)).toBeHidden();
  });
});

test.describe('자리가 바뀔 선수 표시', () => {
  const swapping = (page) =>
    icons(page).evaluateAll((elements) => elements.flatMap((el, index) => ('swapping' in el.dataset ? [index] : [])));
  const moveTo = (page, { x, y }) => page.mouse.move(x, y, { steps: 8 });

  test('겹치면 두 선수를 함께 표시하고, 놓으면 그 둘이 바뀐다', async ({ page }) => {
    await loadSavedFormation(page);
    const from = await iconCenter(page, RCM);
    const target = await iconCenter(page, LCM);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await moveTo(page, target);
    await expect.poll(() => swapping(page)).toEqual([RCM, LCM]);
    await page.mouse.up();
    await expect.poll(() => swapping(page)).toEqual([]);
    expect((await getSlots(page))[LCM].position).toBe('RCM');
  });

  test('겹치지 않아도 자리가 바뀌는 구역이면 표시하고, 빈 구역으로 옮기면 사라진다', async ({ page }) => {
    await loadSavedFormation(page);
    const before = await getSlots(page);
    const from = await iconCenter(page, CDM);
    const lcm = await iconCenter(page, LCM);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await moveTo(page, { x: lcm.x, y: lcm.y + 35 });
    await expect.poll(() => swapping(page)).toEqual([CDM, LCM]);
    await moveTo(page, { x: from.x, y: from.y - 90 });
    await expect.poll(() => swapping(page)).toEqual([]);
    await page.mouse.up();
    await expect.poll(async () => (await getSlots(page))[CDM].position).toBe('CM');
    expect((await getSlots(page))[LCM]).toEqual(before[LCM]);
  });
});

test.describe('놓을 구역 표시', () => {
  const zone = (page) => page.locator('[data-drop-zone]');
  const position = async (page, index) => (await getSlots(page))[index].position;

  test('끄는 동안 놓을 구역과 포지션을 보여주고, 놓으면 그 포지션이 된다', async ({ page }) => {
    await loadSavedFormation(page);
    const from = await iconCenter(page, CDM);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await expect(zone(page)).toHaveCount(0); // 누르기만 했을 때

    await page.mouse.move(from.x, from.y + 5, { steps: 2 });
    await expect(zone(page)).toHaveAttribute('data-drop-zone', 'CDM');

    await page.mouse.move(from.x, from.y - 90, { steps: 8 });
    await expect(zone(page)).toHaveAttribute('data-drop-zone', 'CM');
    expect(await position(page, CDM)).toBe('CM');
    const box = await zone(page).boundingBox();
    expect(from.x).toBeGreaterThan(box.x);
    expect(from.x).toBeLessThan(box.x + box.width);
    expect(from.y - 90).toBeGreaterThan(box.y);
    expect(from.y - 90).toBeLessThan(box.y + box.height);

    await page.mouse.up();
    await expect(zone(page)).toHaveCount(0);
    expect(await position(page, CDM)).toBe('CM');
  });

  test('경기장 밖으로 끌면 가장 가까운 가장자리 구역을 표시한다', async ({ page }) => {
    await loadSavedFormation(page);
    const from = await iconCenter(page, CDM);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(1, from.y, { steps: 8 });
    await expect(zone(page)).toHaveAttribute('data-drop-zone', 'LWB');
    await page.mouse.up();
    await expect(zone(page)).toHaveCount(0);
    expect(await position(page, CDM)).toBe('LWB');
  });

  test('구역 경계에서 다른 선수와 겹치면 그 선수의 구역을 표시하고, 놓으면 그 포지션이 된다', async ({ page }) => {
    await loadSavedFormation(page);
    const pitchHeight = await icons(page).first().evaluate((el) => el.parentElement.offsetParent.clientHeight);
    const lcm = await iconCenter(page, LCM);
    const zoneEnd = Math.floor(lcm.y + pitchHeight * 0.05); // LCM 구역의 아래쪽 끝. 마우스 좌표는 정수로 전달됩니다.
    await dragIcon(page, LCM, { x: lcm.x, y: zoneEnd });
    await expect.poll(async () => (await iconCenter(page, LCM)).y).toBeCloseTo(zoneEnd, 0);

    const from = await iconCenter(page, CDM);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(lcm.x, lcm.y + pitchHeight * 0.09, { steps: 8 }); // 좌표만 보면 LDM 구역
    await expect(zone(page)).toHaveAttribute('data-drop-zone', 'LCM');
    await page.mouse.up();
    expect(await position(page, CDM)).toBe('LCM');
    expect(await position(page, LCM)).toBe('CDM');
  });
});

test.describe('손가락으로 드래그', () => {
  test.use({ hasTouch: true });

  test('위치만 바뀌고 선택되지 않으며, 탭하면 선택된다', async ({ page }) => {
    await loadSavedFormation(page);
    const from = await iconCenter(page, CDM);
    const touch = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });

    await send('touchStart', [from]);
    for (let step = 1; step <= 6; step++) await send('touchMove', [{ x: from.x, y: from.y - step * 15 }]);
    await send('touchEnd', []);

    await expect.poll(async () => (await getSlots(page))[CDM].position).toBe('CM');
    await expect(page.getByText(swapHint)).toBeHidden();

    const moved = await iconCenter(page, CDM);
    await page.touchscreen.tap(moved.x, moved.y);
    await expect(page.getByText(swapHint)).toBeVisible();
  });

  test('끌던 중에 터치가 취소되면 제자리로 돌아가고, 다른 곳을 만져도 움직이지 않는다', async ({ page }) => {
    await loadSavedFormation(page);
    const before = await getSlots(page);
    const from = await iconCenter(page, CDM);
    const touch = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });

    await send('touchStart', [from]);
    for (let step = 1; step <= 5; step++) await send('touchMove', [{ x: from.x, y: from.y - step * 10 }]);
    await expect.poll(async () => (await getSlots(page))[CDM].top).not.toBe(before[CDM].top);
    await send('touchCancel', []);
    await expect.poll(() => getSlots(page)).toEqual(before);

    const label = await page.getByText('배정되지 않은 선수').boundingBox();
    await send('touchStart', [{ x: label.x + 10, y: label.y + 5 }]);
    for (let step = 1; step <= 5; step++) await send('touchMove', [{ x: label.x + 10 + step * 20, y: label.y - step * 40 }]);
    await send('touchEnd', []);
    expect(await getSlots(page)).toEqual(before);
  });

  test('끌던 중에 다른 손가락이 다른 선수에 닿았다 떨어져도 처음 선수만 끌린다', async ({ page }) => {
    await loadSavedFormation(page);
    const before = await getSlots(page);
    const from = await iconCenter(page, CDM);
    const other = await iconCenter(page, RCM);
    const touch = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
    const first = (distance) => ({ x: from.x, y: from.y - distance, id: 1 });
    const second = (distance) => ({ x: other.x + distance, y: other.y, id: 2 });

    await send('touchStart', [first(0)]);
    await send('touchMove', [first(20)]);
    await send('touchStart', [first(20), second(0)]);
    await send('touchMove', [first(40), second(30)]);
    await send('touchMove', [first(40)]); // 빠진 손가락은 뗀 것으로 처리됩니다.
    await send('touchMove', [first(90)]);
    await send('touchEnd', []);

    await expect.poll(async () => (await getSlots(page))[CDM].position).toBe('CM');
    expect((await getSlots(page))[RCM]).toEqual(before[RCM]);
  });
});

test.describe('저장하는 동안', () => {
  const nameInput = (page) => page.getByPlaceholder('예: 공격형 4-3-3');
  // PUT 요청에만 reply로 응답합니다.
  const onUpdate = (page, reply) =>
    page.route('**/api/formation/7', (route) => (route.request().method() === 'PUT' ? reply(route) : route.fallback()));

  test('실패하면 입력한 내용이 남아 바로 다시 저장할 수 있다', async ({ page }) => {
    await loadSavedFormation(page);
    await onUpdate(page, (route) => route.fulfill({ status: 500, json: {} }));
    await button(page, '포메이션 저장하기').click();
    await nameInput(page).fill('새 이름');
    await page.getByPlaceholder('예: 강남 유나이티드').fill('새 상대');
    await button(page, '저장').click();
    await expect(page.getByText('포메이션 처리(저장/수정)에 실패했습니다.')).toBeVisible();
    await expect(nameInput(page)).toHaveValue('새 이름');
    await expect(page.getByPlaceholder('예: 강남 유나이티드')).toHaveValue('새 상대');

    await page.unroute('**/api/formation/7');
    await button(page, '저장').click();
    await expect(page.locator('header')).toContainText('FC테스트 vs 새 상대새 이름');
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('뒤로 가려 했어도 저장이 끝나면 나갈지 묻는 창이 닫힌다', async ({ page }) => {
    await loadSavedFormation(page);
    let finish;
    await onUpdate(page, async (route) => {
      await new Promise((resolve) => (finish = resolve));
      return route.fallback();
    });
    await page.getByPlaceholder('이름 입력').fill('새심판');
    await button(page, '포메이션 저장하기').click();
    await button(page, '저장').click();
    await expectLeaveWarning(page);
    await expect.poll(() => !!finish).toBe(true);
    finish();
    await expect(page.getByText(/성공적으로 수정되었습니다/)).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expectLeavesFreely(page);
  });
});

test.describe('저장하지 않은 변경사항 경고', () => {
  test('새로고침은 바꾼 내용이 있을 때만 브라우저가 묻는다', async ({ page }) => {
    const asked = [];
    page.on('dialog', (dialog) => {
      asked.push(dialog.type());
      return dialog.accept();
    });
    await page.reload();
    await expect(icons(page)).toHaveCount(11);
    expect(asked).toEqual([]);

    await page.getByPlaceholder('이름 입력').fill('심판');
    await page.reload();
    await expect(icons(page)).toHaveCount(11);
    expect(asked).toEqual(['beforeunload']);
  });

  test('아무것도 바꾸지 않으면 경고하지 않는다', async ({ page }) => {
    await expectLeavesFreely(page);
  });

  test('다른 쿼터를 보기만 하면 경고하지 않는다', async ({ page }) => {
    await quarterTab(page, 2).click();
    await expectLeavesFreely(page);
  });

  test('불러오기만 하면 경고하지 않는다', async ({ page }) => {
    await loadSavedFormation(page);
    await expectLeavesFreely(page);
  });

  test('선수를 옮기면 경고한다', async ({ page }) => {
    const from = await iconCenter(page, CDM);
    await dragIcon(page, CDM, { x: from.x, y: from.y - 90 });
    await expectLeaveWarning(page);
  });

  test('심판 이름만 바꿔도 경고한다', async ({ page }) => {
    await page.getByPlaceholder('이름 입력').fill('박심판');
    await expectLeaveWarning(page);
  });

  test('저장하면 경고하지 않는다', async ({ page }) => {
    await loadSavedFormation(page);
    await page.getByPlaceholder('이름 입력').fill('박심판');
    await saveAs(page, '새 이름');

    expect(calls).toContain('PUT /api/formation/7');
    await expectLeavesFreely(page);
  });

  test('초기화하면 경고하지 않는다', async ({ page }) => {
    await loadSavedFormation(page);
    await button(page, '포메이션 초기화').click();
    await button(page, '초기화').click();
    await expect(icons(page).nth(CDM)).toContainText('PLAYER');
    await expectLeavesFreely(page);
  });
});

test.describe('저장하지 않고 나가려 할 때', () => {
  const dialog = (page) => page.getByRole('dialog', { name: '저장하지 않은 변경사항이 있어요' });
  const tryToLeave = async (page) => {
    await button(page, '뒤로 가기').click();
    await expect(dialog(page)).toBeVisible();
  };

  test('나가기를 누르면 저장하지 않고 나간다', async ({ page }) => {
    await loadSavedFormation(page);
    await page.getByPlaceholder('이름 입력').fill('박심판');
    await tryToLeave(page);
    await button(page, '나가기').click();
    await expect(page).toHaveURL(/#\/teams\/1$/);
    expect(calls.filter((call) => /^(POST|PUT) /.test(call))).toEqual([]);
  });

  test('창 바깥을 누르면 바꾼 내용을 그대로 두고 머무른다', async ({ page }) => {
    await page.getByPlaceholder('이름 입력').fill('박심판');
    await tryToLeave(page);
    await page.mouse.click(10, 100);
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\/formation$/);
    await expect(page.getByPlaceholder('이름 입력')).toHaveValue('박심판');
    await tryToLeave(page);
  });

  test('저장하기를 누르면 저장한 뒤 나간다', async ({ page }) => {
    await loadSavedFormation(page);
    await page.getByPlaceholder('이름 입력').fill('박심판');
    await tryToLeave(page);
    await button(page, '저장하기').click();
    await button(page, '저장').click();
    await expect(page).toHaveURL(/#\/teams\/1$/);
    expect(calls).toContain('PUT /api/formation/7');
  });

  test('새 라인업도 저장한 뒤 나간다', async ({ page }) => {
    await fillQuarter(page);
    await tryToLeave(page);
    await button(page, '저장하기').click();
    await page.getByPlaceholder('예: 공격형 4-3-3').fill('새 전술');
    await button(page, '저장').click();
    await expect(page).toHaveURL(/#\/teams\/1$/);
    await expect(page.getByText('새 전술', { exact: true })).toBeVisible();
  });

  test('저장 창을 취소하면 머무르고, 이후 평소처럼 저장하면 나가지 않는다', async ({ page }) => {
    await loadSavedFormation(page);
    await page.getByPlaceholder('이름 입력').fill('박심판');
    await tryToLeave(page);
    await button(page, '저장하기').click();
    await closeSaveSheet(page);
    await saveAs(page, '새 이름');
    await expect(page).toHaveURL(/\/formation\/7$/);
    await expect(icons(page)).toHaveCount(11);
  });

  test('저장할 수 없는 상태면 이유를 알리고 머무른다', async ({ page }) => {
    await page.getByPlaceholder('이름 입력').fill('박심판');
    await tryToLeave(page);
    await button(page, '저장하기').click();
    await expect(page.getByText(/저장할 내용이 없습니다/)).toBeVisible();
    await expect(page).toHaveURL(/\/formation$/);
  });
});

test('새로 저장한 포메이션을 다시 저장하면 새로 만들지 않고 수정한다', async ({ page }) => {
  await fillQuarter(page);
  await saveAs(page, '첫 저장');
  await page.getByPlaceholder('이름 입력').fill('박심판');
  await saveAs(page, '두 번째 저장');

  const saves = calls.filter((call) => /^(POST|PUT) /.test(call));
  expect(saves).toEqual(['POST /api/formation', expect.stringMatching(/^PUT \/api\/formation\/\d+$/)]);
});

test.describe('저장 창의 포메이션 이름', () => {
  const openSaveModal = async (page) => {
    await button(page, '포메이션 저장하기').click();
    return page.getByPlaceholder('예: 공격형 4-3-3');
  };

  test('불러온 포메이션은 이름이 채워져 있어 바로 저장할 수 있다', async ({ page }) => {
    await loadSavedFormation(page);
    await expect(await openSaveModal(page)).toHaveValue('저장된 전술');

    await button(page, '저장').click();
    await expect(page.getByText(/"저장된 전술".*성공적으로 수정되었습니다/)).toBeVisible();
    expect(calls).toContain('PUT /api/formation/7');
  });

  test('이름은 필수라서 비어 있거나 공백뿐이면 저장할 수 없다', async ({ page }) => {
    await fillQuarter(page);
    const name = await openSaveModal(page);
    await expect(page.getByText('포메이션 이름필수')).toBeVisible();
    await expect(button(page, '저장')).toBeDisabled();
    await name.fill('   ');
    await expect(button(page, '저장')).toBeDisabled();
    await name.fill('새 전술');
    await expect(button(page, '저장')).toBeEnabled();
  });

  test('이름을 고치다 취소하면 원래 이름으로 돌아온다', async ({ page }) => {
    await loadSavedFormation(page);
    await (await openSaveModal(page)).fill('고치던 이름');
    await closeSaveSheet(page);
    await expect(await openSaveModal(page)).toHaveValue('저장된 전술');
  });

  test('이름을 바꿔 저장하면 다음에는 바뀐 이름이 채워진다', async ({ page }) => {
    await loadSavedFormation(page);
    await saveAs(page, '바꾼 이름');
    await expect(await openSaveModal(page)).toHaveValue('바꾼 이름');
  });

  test('저장본이 없는 새 포메이션은 비어 있다', async ({ page }) => {
    await fillQuarter(page);
    await expect(await openSaveModal(page)).toHaveValue('');
  });
});

test.describe('라인업 공유', () => {
  const share = (page) => page.getByRole('dialog', { name: '라인업 공유' });
  const card = (page, name) => share(page).getByRole('group', { name });
  const pill = (page, name) => share(page).getByRole('button', { name, exact: true });

  const openShare = async (page) => {
    await button(page, '포메이션 공유').click();
    await expect(share(page)).toBeVisible();
  };

  // 저장된 전술은 1쿼터만 차 있으므로, 2쿼터에도 한 명을 배정합니다.
  const fillSecondQuarter = async (page) => {
    await quarterTab(page, 2).click();
    await icons(page).first().click();
    await page.getByRole('region', { name: '배정되지 않은 선수' }).getByText('선수1', { exact: true }).click();
    await expect(icons(page).first()).toContainText('선수1');
  };

  // 휴대폰처럼 파일을 공유할 수 있게 하고, 공유한 파일을 window.shared에 모읍니다.
  const mockShare = (page) =>
    page.evaluate(() => {
      window.shared = [];
      navigator.canShare = () => true;
      navigator.share = async ({ files, title }) => {
        window.shared.push({ title, files, names: files.map((file) => file.name) });
      };
    });

  test('카드에 팀, 경기, 현재 포지션, 명단, 심판이 담긴다', async ({ page }) => {
    await loadSavedFormation(page);
    await fillSecondQuarter(page);
    await openShare(page);

    const first = card(page, '1쿼터 카드');
    await expect(first).toContainText('FC테스트');
    await expect(first).toContainText(/[A-Z]{3} (\d{4}\.)?12\.\d+ · \d{2}:\d{2}/);
    await expect(first).toContainText('1쿼터 · vs 강남 유나이티드 · 탄천 풋살장');
    await expect(first).toContainText('심판 김심판');
    await expect(first.getByRole('listitem')).toHaveCount(11);
    await expect(first.getByRole('listitem').first()).toContainText('선수1');
    // 경기장에는 지금 서 있는 자리를, 명단에는 포지션 그룹을 보여줍니다.
    for (const position of ['LW', 'ST', 'RW', 'CDM', 'LCB']) {
      await expect(first.getByText(position, { exact: true })).toHaveCount(1);
    }
    await expect(first.getByRole('listitem').filter({ hasText: '선수10' })).toContainText('FW');

    const second = card(page, '2쿼터 카드');
    await expect(second.getByRole('listitem')).toHaveCount(1);
    await expect(second).not.toContainText('선수2');
    await expect(second).not.toContainText('심판');
  });

  test('출전표에 선수마다 뛰는 쿼터와 자리가 담긴다', async ({ page }) => {
    await loadSavedFormation(page);
    await fillSecondQuarter(page);
    await openShare(page);
    await pill(page, '출전표').click();

    const table = card(page, '출전표 카드');
    await expect(table).toContainText('출전표 · vs 강남 유나이티드 · 탄천 풋살장');
    await expect(table.getByRole('columnheader')).toHaveText(['1Q', '2Q']); // 선수가 있는 쿼터만
    await expect(table.getByRole('rowheader')).toHaveText(Array.from({ length: 11 }, (_, i) => `선수${i + 1}`));
    const secondQuarterPosition = await getSlots(page).then((slots) => slots[0].position);
    await expect(table.getByRole('row').nth(1).getByRole('cell')).toHaveText(['1', 'GK', secondQuarterPosition]);
    await expect(table.getByRole('row').nth(10).getByRole('cell')).toHaveText(['10', 'ST', '-']);
  });

  test('선수가 있는 쿼터가 모두 선택되어 있고, 골라서 바꿀 수 있다', async ({ page }) => {
    await loadSavedFormation(page);
    await fillSecondQuarter(page);
    await openShare(page);

    await expect(pill(page, '1Q')).toHaveAttribute('aria-pressed', 'true');
    await expect(pill(page, '2Q')).toHaveAttribute('aria-pressed', 'true');
    await expect(pill(page, '3Q')).toBeDisabled();
    await expect(share(page).getByRole('img', { name: '2장 중 1번째' })).toBeVisible();

    await card(page, '2쿼터 카드').click();
    await expect(share(page).getByRole('img', { name: '2장 중 2번째' })).toBeVisible();

    // 출전표는 쿼터 선택과 상관없이 켜고 끄며, 켜면 그 카드로 넘어갑니다.
    await card(page, '1쿼터 카드').click();
    await expect(share(page).getByRole('img', { name: '2장 중 1번째' })).toBeVisible();
    await pill(page, '출전표').click();
    await expect(share(page).getByRole('img', { name: '3장 중 3번째' })).toBeVisible();
    await expect(card(page, '출전표 카드')).toBeInViewport({ ratio: 0.99 });
    await expect(pill(page, '1Q')).toHaveAttribute('aria-pressed', 'true');
    await expect(pill(page, '2Q')).toHaveAttribute('aria-pressed', 'true');

    await pill(page, '1Q').click();
    await pill(page, '2Q').click();
    await expect(share(page).getByRole('group')).toHaveCount(1);
    await expect(card(page, '출전표 카드')).toBeInViewport({ ratio: 0.99 });
    await pill(page, '1Q').click();
    await expect(share(page).getByRole('img', { name: '2장 중 1번째' })).toBeVisible();
    await pill(page, '1Q').click();
    await pill(page, '출전표').click();
    await expect(share(page).getByText('공유할 카드를 골라주세요')).toBeVisible();
    await expect(pill(page, '공유하기')).toBeDisabled();
    await expect(pill(page, '이미지 저장')).toBeDisabled();

    // 다시 열면 처음 상태로 돌아갑니다.
    await pill(page, '닫기').click();
    await openShare(page);
    await expect(pill(page, '1Q')).toHaveAttribute('aria-pressed', 'true');
  });

  test('배정한 선수가 없으면 공유할 수 없다', async ({ page }) => {
    await openShare(page);
    await expect(share(page).getByText('선수를 배정한 쿼터가 없어요')).toBeVisible();
    await expect(pill(page, '공유하기')).toBeDisabled();
  });

  test('이미지를 저장하고, 이후 경고하지 않는다', async ({ page }) => {
    await loadSavedFormation(page);
    await openShare(page);

    const download = page.waitForEvent('download');
    await pill(page, '이미지 저장').click();
    expect((await download).suggestedFilename()).toBe('formation_Q1.png');

    await pill(page, '닫기').click();
    await expectLeavesFreely(page);
  });

  test('공유를 지원하지 않는 PC에서는 공유하기도 다운로드한다', async ({ page }) => {
    await loadSavedFormation(page);
    await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }));
    await openShare(page);
    const download = page.waitForEvent('download');
    await pill(page, '공유하기').click();
    expect((await download).suggestedFilename()).toBe('formation_Q1.png');
  });

  test('휴대폰에서는 고른 쿼터와 출전표를 한 번에 공유한다', async ({ page }) => {
    await loadSavedFormation(page);
    await fillSecondQuarter(page);
    await mockShare(page);
    await openShare(page);

    await pill(page, '공유하기').click();
    await page.waitForFunction(() => window.shared.length === 1);
    await pill(page, '출전표').click();
    await pill(page, '공유하기').click();
    await page.waitForFunction(() => window.shared.length === 2);

    const shared = await page.evaluate(() => window.shared.map(({ title, names }) => ({ title, names })));
    expect(shared).toEqual([
      { title: 'FC테스트 포메이션', names: ['formation_Q1.png', 'formation_Q2.png'] },
      { title: 'FC테스트 포메이션', names: ['formation_Q1.png', 'formation_Q2.png', 'formation_table.png'] },
    ]);
  });

  test('브라우저가 공유 창을 막으면 다시 눌러 바로 공유할 수 있다', async ({ page }) => {
    await loadSavedFormation(page);
    await mockShare(page);
    await page.evaluate(() => {
      const share = navigator.share;
      navigator.share = async () => {
        navigator.share = share;
        throw new DOMException('', 'NotAllowedError');
      };
    });
    await openShare(page);
    await pill(page, '공유하기').click();
    await expect(page.getByText('이미지가 준비됐어요. 공유하기를 한 번 더 눌러주세요.')).toBeVisible();
    await pill(page, '공유하기').click();
    await page.waitForFunction(() => window.shared.length === 1);
  });

  test('공유 이미지에 경기장과 유니폼 색이 담긴다', async ({ page }) => {
    await loadSavedFormation(page);
    await mockShare(page);
    await openShare(page);
    await pill(page, '공유하기').click();
    await page.waitForFunction(() => window.shared.length === 1);

    // 디자인 값과 같은 색의 픽셀이 이미지에서 차지하는 비율(%)
    const { size, ratios } = await page.evaluate(async () => {
      const bitmap = await createImageBitmap(window.shared[0].files[0]);
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
      context.drawImage(bitmap, 0, 0);
      const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      const rootStyle = getComputedStyle(document.documentElement);

      const ratios = Object.fromEntries(
        ['share-card', 'grass-a', 'grass-b', 'kit-field', 'kit-gk'].map((name) => {
          const hex = rootStyle.getPropertyValue(`--color-${name}`).trim();
          const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
          let count = 0;
          for (let i = 0; i < data.length; i += 4) {
            if (Math.abs(data[i] - r) + Math.abs(data[i + 1] - g) + Math.abs(data[i + 2] - b) <= 4) count++;
          }
          return [name, (count / (data.length / 4)) * 100];
        })
      );
      return { ratios, size: [bitmap.width, bitmap.height] };
    });
    // 기기의 화면 크기와 상관없이 항상 같은 크기입니다.
    expect(size).toEqual([1216, 1520]);
    expect(ratios['share-card']).toBeGreaterThan(30);
    expect(ratios['grass-a']).toBeGreaterThan(10);
    expect(ratios['grass-b']).toBeGreaterThan(10);
    expect(ratios['kit-field']).toBeGreaterThan(1);
    expect(ratios['kit-gk']).toBeGreaterThan(0.05);
  });
});
