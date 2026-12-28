// src/utils/formationConstants.js

// 축구장 구역 경계 정의 (단위: %)
// 각 포지션 슬롯의 사각형 경계 (minX, maxX, minY, maxY) 및 중심 좌표를 정의합니다.
export const SLOT_ZONES_BOUNDS = {
  // Defense/GK Zone: Y > 85%
  GK: { minX: 40, maxX: 60, minY: 87, maxY: 100, centerX: 50, centerY: 92 }, // Goalkeeper

  // Defensive Zone
  LWB: { minX: 7, maxX: 24, minY: 60, maxY: 73, centerX: 16, centerY: 66 }, // Left Wing Back
  LB: { minX: 7, maxX: 24, minY: 73, maxY: 85, centerX: 16, centerY: 79 }, // Left Back
  LCB: { minX: 24, maxX: 40, minY: 71, maxY: 85, centerX: 36, centerY: 78 }, // Left Center Back
  CB: { minX: 40, maxX: 60, minY: 71, maxY: 85, centerX: 50, centerY: 78 }, // Center Back
  RCB: { minX: 60, maxX: 76, minY: 71, maxY: 85, centerX: 64, centerY: 78 }, // Right Center Back
  RB: { minX: 76, maxX: 93, minY: 73, maxY: 85, centerX: 84, centerY: 79 }, // Right Back
  RWB: { minX: 76, maxX: 93, minY: 60, maxY: 73, centerX: 84, centerY: 66 }, // Right Wing Back

  // Midfield Zone
  LDM: { minX: 24, maxX: 40, minY: 57, maxY: 71, centerX: 32, centerY: 64 }, // Left Defensive Mid
  CDM: { minX: 40, maxX: 60, minY: 57, maxY: 71, centerX: 50, centerY: 64 }, // Central Defensive Mid
  RDM: { minX: 60, maxX: 76, minY: 57, maxY: 71, centerX: 68, centerY: 64 }, // Right Defensive Mid

  LCM: { minX: 24, maxX: 40, minY: 43, maxY: 57, centerX: 32, centerY: 50 }, // Left Center Mid
  CM: { minX: 40, maxX: 60, minY: 43, maxY: 57, centerX: 50, centerY: 50 }, // Central Mid
  RCM: { minX: 60, maxX: 76, minY: 43, maxY: 57, centerX: 68, centerY: 50 }, // Right Center Mid

  LAM: { minX: 24, maxX: 40, minY: 29, maxY: 43, centerX: 32, centerY: 36 }, // Left Attacking Mid
  CAM: { minX: 40, maxX: 60, minY: 29, maxY: 43, centerX: 50, centerY: 36 }, // Central Attacking Mid
  RAM: { minX: 60, maxX: 76, minY: 29, maxY: 43, centerX: 68, centerY: 36 }, // Right Attacking Mid

  LM: { minX: 7, maxX: 24, minY: 30, maxY: 60, centerX: 16, centerY: 45 }, // Left Mid
  RM: { minX: 76, maxX: 93, minY: 30, maxY: 60, centerX: 84, centerY: 45 }, // Right Mid

  // Forward Zone
  LW: { minX: 7, maxX: 24, minY: 0, maxY: 30, centerX: 16, centerY: 15 }, // Left Wing
  LS: { minX: 24, maxX: 40, minY: 0, maxY: 15, centerX: 32, centerY: 7 }, // Left Striker
  ST: { minX: 40, maxX: 60, minY: 0, maxY: 15, centerX: 50, centerY: 9 }, // Striker
  RS: { minX: 60, maxX: 76, minY: 0, maxY: 15, centerX: 68, centerY: 7 }, // Right Striker
  RW: { minX: 76, maxX: 93, minY: 0, maxY: 30, centerX: 84, centerY: 15 }, // Right Wing

  LF: { minX: 24, maxX: 40, minY: 15, maxY: 29, centerX: 32, centerY: 22 }, // Left Forward
  CF: { minX: 40, maxX: 60, minY: 15, maxY: 29, centerX: 50, centerY: 22 }, // Center Forward
  RF: { minX: 60, maxX: 76, minY: 15, maxY: 29, centerX: 68, centerY: 22 }, // Right Forward
};

// 좌표가 들어 있는 구역의 posKey를 찾습니다. 어느 구역에도 없으면 null입니다.
export const findZoneKeyByCoordinates = (dropX, dropY) => {
  for (const [posKey, bounds] of Object.entries(SLOT_ZONES_BOUNDS)) {
    const isXInBound = dropX >= bounds.minX && dropX <= bounds.maxX;
    const isYInBound = dropY >= bounds.minY && dropY <= bounds.maxY;

    if (isXInBound && isYInBound) {
      return posKey;
    }
  }
  return null;
};

// 4-3-3 배치의 자리. 이 순서대로 1번부터 id를 붙입니다.
const DEFAULT_SLOTS = ['GK', 'RB', 'RCB', 'LCB', 'LB', 'RCM', 'CDM', 'LCM', 'RW', 'ST', 'LW'];

// 선수를 배정하지 않은 4-3-3 배치를 만듭니다.
export const calculateInitialFormation = () =>
  DEFAULT_SLOTS.map((posKey, index) => ({
    id: index + 1,
    dbPlayerId: null, // 배정된 선수의 ID
    name: 'PLAYER',
    backNumber: '+',
    posKey, // 지금 서 있는 구역
    x: SLOT_ZONES_BOUNDS[posKey].centerX, // 경기장 안의 위치(%)
    y: SLOT_ZONES_BOUNDS[posKey].centerY,
  }));

// 선수가 삭제되어 11자리보다 적게 저장된 배치에 빈 자리를 채웁니다.
// 기본 배치에서 비어 있는 구역 가운데, 이미 있는 선수들과 가장 멀리 떨어진 자리부터 고릅니다. (골키퍼 자리는 항상 먼저)
export const fillMissingSlots = (formation) => {
  const slots = [...formation];
  const distanceToNearest = ({ x, y }) => Math.min(...slots.map((slot) => Math.hypot(slot.x - x, slot.y - y)));

  while (slots.length < DEFAULT_SLOTS.length) {
    const candidates = calculateInitialFormation().filter(({ posKey }) => slots.every((slot) => slot.posKey !== posKey));
    const next =
      candidates.find(({ posKey }) => posKey === 'GK') ??
      candidates.reduce((best, slot) => (distanceToNearest(slot) > distanceToNearest(best) ? slot : best));
    slots.push({ ...next, id: slots.length + 1 });
  }
  return slots;
};
