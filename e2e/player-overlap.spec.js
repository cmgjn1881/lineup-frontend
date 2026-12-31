import { test, expect } from '@playwright/test';
import { dragIcon, getSlots, iconCenter, icons, loadSavedFormation, login, mockApi, openFormation } from './helpers';

const GK = 0;
const LCB = 3;
const CDM = 6;

// 아이콘에서 눈에 보이는 부분의 위와 아래
const visibleBox = (page, index) =>
  icons(page)
    .nth(index)
    .evaluate((el) => {
      const boxes = [...el.children].filter((child) => getComputedStyle(child).opacity !== '0').map((child) => child.getBoundingClientRect());
      return { top: Math.min(...boxes.map((box) => box.top)), bottom: Math.max(...boxes.map((box) => box.bottom)) };
    });

const dropAt = async (page, index, y) => {
  const pitch = await icons(page).first().evaluate((el) => {
    const { left, top, width, height } = el.parentElement.offsetParent.getBoundingClientRect();
    return { left, top, width, height };
  });
  await dragIcon(page, index, { x: pitch.left + pitch.width / 2, y: pitch.top + (pitch.height * y) / 100 });
};

// maxOverlap: 골키퍼와 겹쳐도 되는 높이(px). 아주 낮은 화면은 자리가 모자라 조금 겹칩니다.
for (const { maxOverlap, ...viewport } of [
  { width: 430, height: 932, maxOverlap: 1 },
  { width: 390, height: 844, maxOverlap: 1 },
  { width: 390, height: 664, maxOverlap: 1 },
  { width: 375, height: 553, maxOverlap: 12 },
]) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test.beforeEach(async ({ page }) => {
      await mockApi(page);
      await login(page);
      await openFormation(page);
      await loadSavedFormation(page);
    });

    test('중앙수비수를 어디에 놓아도 골키퍼를 가리지 않는다', async ({ page }) => {
      for (const y of [78, 99]) {
        await dropAt(page, CDM, y);
        await expect.poll(async () => (await getSlots(page))[CDM].position).toBe('CB');
        await expect
          .poll(async () => (await visibleBox(page, CDM)).bottom - (await visibleBox(page, GK)).top)
          .toBeLessThanOrEqual(maxOverlap);
      }
    });

    test('위아래로 이웃한 자리의 선수가 겹치지 않고, 겹치면 위쪽 선수가 앞에 보인다', async ({ page }) => {
      test.skip(viewport.height < 600, '아주 낮은 화면은 자리가 모자라 겹칩니다.');
      await dropAt(page, LCB, 78);
      await expect.poll(async () => (await getSlots(page))[LCB].position).toBe('CB');
      await expect
        .poll(async () => (await visibleBox(page, CDM)).bottom - (await visibleBox(page, LCB)).top)
        .toBeLessThanOrEqual(1);

      const zIndex = (index) => icons(page).nth(index).evaluate((el) => Number(el.parentElement.style.zIndex));
      expect(await zIndex(CDM)).toBeGreaterThan(await zIndex(LCB));
      expect(await zIndex(LCB)).toBeGreaterThan(await zIndex(GK));
    });

    test('수비수는 모두 같은 높이까지 내려가고, 옆으로 끌어도 높이가 바뀌지 않는다', async ({ page }) => {
      await dropAt(page, CDM, 45); // 앞을 비웁니다.
      const pitch = await icons(page).first().evaluate((el) => {
        const { left, top, width, height } = el.parentElement.offsetParent.getBoundingClientRect();
        return { left, top, width, height };
      });
      const from = await iconCenter(page, LCB);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      const heights = [];
      for (const x of [16, 32, 38, 42, 50, 58, 62, 68, 84]) {
        await page.mouse.move(pitch.left + (pitch.width * x) / 100, pitch.top + pitch.height, { steps: 2 });
        heights.push((await iconCenter(page, LCB)).y);
      }
      await page.mouse.up();
      expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1);
    });

    test('앞에서 수비형 미드필더를 움직여도 중앙수비수는 움직이지 않는다', async ({ page }) => {
      await dropAt(page, LCB, 78);
      await expect.poll(async () => (await getSlots(page))[LCB].position).toBe('CB');
      const before = (await getSlots(page))[LCB];
      for (const y of [66, 58, 45]) {
        await dropAt(page, CDM, y);
        expect((await getSlots(page))[LCB]).toEqual(before);
      }
    });
  });
}
