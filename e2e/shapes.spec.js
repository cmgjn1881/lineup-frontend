import { test, expect } from '@playwright/test';
import { calculateInitialFormation } from '../src/utils/formationConstants.js';
import { SHAPES, applyShape, findShape } from '../src/utils/shapes.js';
import {
  button, dragIcon, expectLeavesFreely, getSlots, iconCenter, icons, loadSavedFormation, login, mockApi, openFormation, quarterTab,
} from './helpers';

const shape = (name) => SHAPES.find((candidate) => candidate.name === name);
const positionOf = (formation, id) => formation.find((slot) => slot.id === id).posKey;

test.describe('대형 정의', () => {
  test('모든 대형은 서로 다른 구역의 10자리이고, 이름과 줄마다 인원이 같다', () => {
    for (const { name, spots } of SHAPES) {
      expect(new Set(spots.map(({ posKey }) => posKey)).size, name).toBe(10);
      expect(spots.some(({ posKey }) => posKey === 'GK'), name).toBe(false);
      expect(name.split('-').reduce((sum, count) => sum + Number(count), 0), name).toBe(10);
      const defenders = spots.filter(({ posKey }) => posKey.endsWith('B')).length;
      expect(defenders, name).toBe(Number(name[0]));
    }
  });

  test('어느 대형에서 어느 대형으로 바꿔도 선수가 빠지지 않고 그 대형이 된다', () => {
    for (const from of SHAPES) {
      const start = applyShape(calculateInitialFormation(), from);
      for (const to of SHAPES) {
        const result = applyShape(start, to);
        expect(findShape(result), `${from.name} → ${to.name}`).toBe(to);
        expect(result.map(({ id }) => id)).toEqual(start.map(({ id }) => id));
        expect(result.find(({ posKey }) => posKey === 'GK')).toEqual(start.find(({ posKey }) => posKey === 'GK'));
      }
    }
  });

  test('가까운 자리로 옮긴다', () => {
    const initial = calculateInitialFormation();
    expect(applyShape(initial, shape('4-3-3'))).toEqual(initial);
    const result = applyShape(initial, shape('4-2-2-2'));
    // 2~5번은 수비수, 9~11번은 RW, ST, LW였습니다.
    expect([2, 3, 4, 5].map((id) => positionOf(result, id))).toEqual(['RB', 'RCB', 'LCB', 'LB']);
    for (const id of [9, 10, 11]) expect(['LAM', 'RAM', 'LS', 'RS']).toContain(positionOf(result, id));
  });
});

test.describe('포메이션 화면', () => {
  const shapeButton = (page) => page.getByRole('button', { name: /^대형 바꾸기/ });
  const changeTo = async (page, name) => {
    await shapeButton(page).click();
    await page.getByRole('dialog').getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
  };
  const names = (page) => icons(page).evaluateAll((elements) => elements.map((el) => el.children[2].textContent));

  test.beforeEach(async ({ page }) => {
    await mockApi(page);
    await login(page);
    await openFormation(page);
    await loadSavedFormation(page);
  });

  test('대형을 고르면 배정은 그대로 두고 위치만 바뀌며, 되돌릴 수 있다', async ({ page }) => {
    const before = await getSlots(page);
    const players = await names(page);
    await expect(shapeButton(page)).toHaveText('4-3-3');

    await changeTo(page, '4-2-2-2');
    await expect(shapeButton(page)).toHaveText('4-2-2-2');
    await expect(page.getByText('4-2-2-2 대형으로 바꿨어요')).toBeVisible();
    expect(await names(page)).toEqual(players);
    expect((await getSlots(page)).map(({ position }) => position).sort()).toEqual(
      ['GK', 'LB', 'LCB', 'RCB', 'RB', 'LDM', 'RDM', 'LAM', 'RAM', 'LS', 'RS'].sort()
    );

    await button(page, '되돌리기').click();
    expect(await getSlots(page)).toEqual(before);
    await expect(button(page, '되돌리기')).toBeHidden();
    await expectLeavesFreely(page);
  });

  test('지금 쿼터만 바꾸고, 선수를 옮기면 되돌리기가 사라진다', async ({ page }) => {
    await changeTo(page, '3-5-2');
    await quarterTab(page, 2).click();
    await expect(shapeButton(page)).toHaveText('4-3-3');
    await expect(button(page, '되돌리기')).toBeHidden();

    await quarterTab(page, 1).click();
    await expect(shapeButton(page)).toHaveText('3-5-2');
    await expect(button(page, '되돌리기')).toBeVisible();
    const index = (await getSlots(page)).findIndex(({ position }) => position === 'CDM');
    await page.waitForTimeout(600); // 자리로 미끄러지는 동안에는 위치를 잴 수 없습니다.
    const from = await iconCenter(page, index);
    await dragIcon(page, index, { x: from.x, y: from.y - 150 });
    await expect(shapeButton(page)).toHaveText('대형 선택');
    await expect(button(page, '되돌리기')).toBeHidden();
  });

  test('현재 대형을 표시하고, 바깥을 누르면 바꾸지 않고 닫는다', async ({ page }) => {
    const before = await getSlots(page);
    await shapeButton(page).click();
    await expect(page.getByRole('dialog').getByRole('button', { pressed: true })).toHaveText('4-3-3');
    await button(page, '대형 바꾸기 닫기').click({ position: { x: 10, y: 10 } });
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(await getSlots(page)).toEqual(before);
  });
});
