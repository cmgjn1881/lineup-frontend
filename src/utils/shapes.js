// 자동으로 자리를 맞추는 대형(4-3-3 등)
import { SLOT_ZONES_BOUNDS, findZoneKeyByCoordinates } from './formationConstants';

const toSpot = ([x, y]) => ({ x, y, posKey: findZoneKeyByCoordinates(x, y) });
const zone = (posKey) => [SLOT_ZONES_BOUNDS[posKey].centerX, SLOT_ZONES_BOUNDS[posKey].centerY];

const BACK_FOUR = ['LB', 'LCB', 'RCB', 'RB'].map(zone);
const BACK_THREE = [[30, 78], zone('CB'), [70, 78]];
const TWO_STRIKERS = [[37, 10], [63, 10]];

// 골키퍼를 뺀 10명의 자리(경기장 안의 위치, %). 위에서부터 자주 쓰는 순서로 보여줍니다.
export const SHAPES = Object.entries({
  '4-3-3': [...BACK_FOUR, ...['LCM', 'CDM', 'RCM', 'LW', 'ST', 'RW'].map(zone)],
  '4-4-2': [...BACK_FOUR, [16, 47], [36, 50], [64, 50], [84, 47], ...TWO_STRIKERS],
  '4-2-3-1': [...BACK_FOUR, [36, 61], [64, 61], [16, 37], [50, 36], [84, 37], zone('ST')],
  '4-2-2-2': [...BACK_FOUR, [36, 61], [64, 61], [28, 36], [72, 36], ...TWO_STRIKERS],
  '4-1-4-1': [...BACK_FOUR, zone('CDM'), [16, 42], [36, 45], [64, 45], [84, 42], zone('ST')],
  '3-5-2': [...BACK_THREE, [14, 46], [34, 46], [50, 62], [66, 46], [86, 46], ...TWO_STRIKERS],
  '3-4-3': [...BACK_THREE, [16, 49], [38, 53], [62, 53], [84, 49], ...['LW', 'ST', 'RW'].map(zone)],
  '5-3-2': [...BACK_THREE, [14, 68], [86, 68], ...['LCM', 'CM', 'RCM'].map(zone), ...TWO_STRIKERS],
}).map(([name, spots]) => ({ name, spots: spots.map(toSpot) }));

const isKeeper = ({ posKey }) => posKey === 'GK';
const getZones = (spots) => spots.map(({ posKey }) => posKey).sort().join();

// 지금 배치가 어느 대형인지 찾습니다. 구역이 모두 같으면 조금 옮겼어도 그 대형입니다. 없으면 undefined입니다.
export const findShape = (formation) => {
  const zones = getZones(formation.filter((slot) => !isKeeper(slot)));
  return SHAPES.find(({ spots }) => getZones(spots) === zones);
};

// 모든 선수가 움직이는 거리(제곱의 합)가 가장 작도록 자리를 나눕니다. 결과의 i번째는 slots[i]가 갈 자리입니다.
const matchNearest = (slots, spots) => {
  // 실제 경기장(68m x 105m)의 비율로 거리를 잽니다.
  const cost = (slot, spot) => ((slot.x - spot.x) * 0.68) ** 2 + ((slot.y - spot.y) * 1.05) ** 2;
  // best[used]: 앞의 선수부터 used(비트)에 해당하는 자리를 나눠 가질 때의 가장 작은 합
  const best = Array(1 << spots.length).fill(null);
  best[0] = { total: 0, picked: [] };
  for (let used = 0; used < best.length; used++) {
    if (!best[used] || best[used].picked.length === slots.length) continue;
    const { total, picked } = best[used];
    spots.forEach((spot, index) => {
      if (used & (1 << index)) return;
      const next = used | (1 << index);
      const nextTotal = total + cost(slots[picked.length], spot);
      if (!best[next] || nextTotal < best[next].total) best[next] = { total: nextTotal, picked: [...picked, index] };
    });
  }
  return best.at(-1).picked.map((index) => spots[index]);
};

// 배정된 선수는 그대로 두고 위치만 대형에 맞춥니다. 골키퍼는 움직이지 않습니다.
export const applyShape = (formation, { spots }) => {
  // Android 앱에서 골키퍼를 구역 밖으로 옮겨 저장했으면, 가장 뒤에 있는 선수를 골키퍼 자리로 보냅니다.
  const keeper = formation.find(isKeeper) ?? formation.reduce((last, slot) => (slot.y > last.y ? slot : last));
  const outfield = formation.filter((slot) => slot !== keeper);
  const targets = matchNearest(outfield, spots);
  return formation.map((slot) => {
    if (slot !== keeper) return { ...slot, ...targets[outfield.indexOf(slot)] };
    return isKeeper(slot) ? slot : { ...slot, ...toSpot(zone('GK')) };
  });
};
