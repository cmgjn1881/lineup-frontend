import { test, expect } from '@playwright/test';
import { SLOT_ZONES_BOUNDS, calculateInitialFormation, findZoneKeyByCoordinates } from '../src/utils/formationConstants.js';

const zones = Object.entries(SLOT_ZONES_BOUNDS);

test('모든 구역이 경기장 선 안에 있고, 서로 겹치지 않는다', () => {
  for (const [key, zone] of zones) {
    expect(zone.minX, key).toBeGreaterThanOrEqual(4);
    expect(zone.maxX, key).toBeLessThanOrEqual(96);
    expect(zone.minY, key).toBeGreaterThanOrEqual(2.5);
    expect(zone.maxY, key).toBeLessThanOrEqual(97.5);
    for (const [otherKey, other] of zones) {
      if (key === otherKey) continue;
      const isOverlapping =
        zone.minX < other.maxX && other.minX < zone.maxX && zone.minY < other.maxY && other.minY < zone.maxY;
      expect(isOverlapping, `${key}, ${otherKey}`).toBe(false);
    }
  }
});

test('각 구역의 기본 위치는 그 구역으로 찾는다', () => {
  for (const [key, { centerX, centerY }] of zones) expect(findZoneKeyByCoordinates(centerX, centerY)).toBe(key);
  expect(new Set(calculateInitialFormation().map(({ posKey }) => posKey)).size).toBe(11);
});

test('구역이 없는 곳은 가장 가까운 필드 선수 구역으로 본다', () => {
  expect(findZoneKeyByCoordinates(50, 1)).toBe('ST'); // 골라인 밖
  expect(findZoneKeyByCoordinates(1, 79)).toBe('LB'); // 터치라인 밖
  expect(findZoneKeyByCoordinates(50, 84)).toBe('CB'); // 우리 페널티 박스 앞쪽
  expect(findZoneKeyByCoordinates(30, 92)).toBe('LCB'); // 골키퍼 옆
  expect(findZoneKeyByCoordinates(50, 86)).toBe('GK'); // Android 앱의 기본 골키퍼 위치
});
