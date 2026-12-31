// src/utils/formationConstants.js

// 구역의 경계(단위: %). PitchField.jsx에 그린 경기장 선에 맞춥니다.
// 세로: 왼쪽 측면 | 왼쪽 하프스페이스 | 중앙 | 오른쪽 하프스페이스 | 오른쪽 측면. 측면과 하프스페이스는 페널티 박스의 옆선에서 나뉩니다.
const X = { left: 4, boxLeft: 24, centerLeft: 40, centerRight: 60, boxRight: 76, right: 96 };
// 가로: 상대 페널티 박스 | 공격 | 공격형 미드필더 | 중앙 미드필더(하프라인) | 수비형 미드필더 | 수비 | 우리 페널티 박스
const Y = { top: 2.5, boxTop: 16.8, forward: 30, attackingMid: 43, centralMid: 57, defensiveMid: 70, boxBottom: 83.2, bottom: 97.5 };

const LEFT_WING = { minX: X.left, maxX: X.boxLeft };
const LEFT_HALF = { minX: X.boxLeft, maxX: X.centerLeft };
const CENTER = { minX: X.centerLeft, maxX: X.centerRight };
const RIGHT_HALF = { minX: X.centerRight, maxX: X.boxRight };
const RIGHT_WING = { minX: X.boxRight, maxX: X.right };

const STRIKER_ROW = { minY: Y.top, maxY: Y.boxTop };
const FORWARD_ROW = { minY: Y.boxTop, maxY: Y.forward };
const ATTACKING_MID_ROW = { minY: Y.forward, maxY: Y.attackingMid };
const CENTRAL_MID_ROW = { minY: Y.attackingMid, maxY: Y.centralMid };
const DEFENSIVE_MID_ROW = { minY: Y.centralMid, maxY: Y.defensiveMid };
const DEFENSE_ROW = { minY: Y.defensiveMid, maxY: Y.boxBottom };
// 측면은 두 줄을 한 구역으로 씁니다.
const WINGER_ROW = { minY: Y.top, maxY: Y.forward };
const WIDE_MID_ROW = { minY: Y.forward, maxY: Y.centralMid };

// 포지션별 구역과, 기본 배치에서 선수가 서는 위치(centerX, centerY)
export const SLOT_ZONES_BOUNDS = {
  // Android 앱의 기본 골키퍼 위치(y 86)까지 포함합니다.
  GK: { ...CENTER, minY: 85, maxY: Y.bottom, centerX: 50, centerY: 92 },

  LWB: { ...LEFT_WING, ...DEFENSIVE_MID_ROW, centerX: 16, centerY: 66 },
  LB: { ...LEFT_WING, ...DEFENSE_ROW, centerX: 16, centerY: 79 },
  LCB: { ...LEFT_HALF, ...DEFENSE_ROW, centerX: 36, centerY: 78 },
  CB: { ...CENTER, ...DEFENSE_ROW, centerX: 50, centerY: 78 },
  RCB: { ...RIGHT_HALF, ...DEFENSE_ROW, centerX: 64, centerY: 78 },
  RB: { ...RIGHT_WING, ...DEFENSE_ROW, centerX: 84, centerY: 79 },
  RWB: { ...RIGHT_WING, ...DEFENSIVE_MID_ROW, centerX: 84, centerY: 66 },

  LDM: { ...LEFT_HALF, ...DEFENSIVE_MID_ROW, centerX: 32, centerY: 64 },
  CDM: { ...CENTER, ...DEFENSIVE_MID_ROW, centerX: 50, centerY: 64 },
  RDM: { ...RIGHT_HALF, ...DEFENSIVE_MID_ROW, centerX: 68, centerY: 64 },

  LCM: { ...LEFT_HALF, ...CENTRAL_MID_ROW, centerX: 32, centerY: 50 },
  CM: { ...CENTER, ...CENTRAL_MID_ROW, centerX: 50, centerY: 50 },
  RCM: { ...RIGHT_HALF, ...CENTRAL_MID_ROW, centerX: 68, centerY: 50 },

  LAM: { ...LEFT_HALF, ...ATTACKING_MID_ROW, centerX: 32, centerY: 36 },
  CAM: { ...CENTER, ...ATTACKING_MID_ROW, centerX: 50, centerY: 36 },
  RAM: { ...RIGHT_HALF, ...ATTACKING_MID_ROW, centerX: 68, centerY: 36 },

  LM: { ...LEFT_WING, ...WIDE_MID_ROW, centerX: 16, centerY: 45 },
  RM: { ...RIGHT_WING, ...WIDE_MID_ROW, centerX: 84, centerY: 45 },

  LW: { ...LEFT_WING, ...WINGER_ROW, centerX: 16, centerY: 15 },
  LS: { ...LEFT_HALF, ...STRIKER_ROW, centerX: 32, centerY: 7 },
  ST: { ...CENTER, ...STRIKER_ROW, centerX: 50, centerY: 9 },
  RS: { ...RIGHT_HALF, ...STRIKER_ROW, centerX: 68, centerY: 7 },
  RW: { ...RIGHT_WING, ...WINGER_ROW, centerX: 84, centerY: 15 },

  LF: { ...LEFT_HALF, ...FORWARD_ROW, centerX: 32, centerY: 22 },
  CF: { ...CENTER, ...FORWARD_ROW, centerX: 50, centerY: 22 },
  RF: { ...RIGHT_HALF, ...FORWARD_ROW, centerX: 68, centerY: 22 },
};

// 좌표에서 구역까지의 거리. 구역 안이면 0입니다.
const distanceToZone = (x, y, { minX, maxX, minY, maxY }) =>
  Math.hypot(Math.max(minX - x, 0, x - maxX), Math.max(minY - y, 0, y - maxY));

// 좌표가 들어 있는 구역의 posKey를 찾습니다. 경기장 선 밖처럼 구역이 없는 곳이면 가장 가까운 필드 선수 구역을 씁니다.
export const findZoneKeyByCoordinates = (x, y) => {
  if (distanceToZone(x, y, SLOT_ZONES_BOUNDS.GK) === 0) return 'GK';

  let nearest = null;
  let nearestDistance = Infinity;
  for (const [posKey, bounds] of Object.entries(SLOT_ZONES_BOUNDS)) {
    const distance = distanceToZone(x, y, bounds);
    if (posKey !== 'GK' && distance < nearestDistance) {
      nearest = posKey;
      nearestDistance = distance;
    }
  }
  return nearest;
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
