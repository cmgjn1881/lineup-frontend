// src/utils/positions.js

export const POSITION_GROUPS = ['GK', 'DF', 'MF', 'FW'];

const FORWARD_POSITIONS = ['ST', 'CF', 'LF', 'RF', 'RW', 'LW', 'LS', 'RS'];
const MIDFIELD_POSITIONS = ['CM', 'LCM', 'RCM', 'CDM', 'LDM', 'RDM', 'CAM', 'LAM', 'RAM', 'LM', 'RM'];
const DEFENSE_POSITIONS = ['CB', 'LCB', 'RCB', 'LWB', 'RWB', 'LB', 'RB'];

// 세부 포지션(ST, CDM 등)을 포지션 그룹(FW, MF, DF, GK)으로 바꿉니다.
export const getPositionGroup = (position) => {
  if (FORWARD_POSITIONS.includes(position)) return 'FW';
  if (MIDFIELD_POSITIONS.includes(position)) return 'MF';
  if (DEFENSE_POSITIONS.includes(position)) return 'DF';
  return position;
};

// 자리(posKey)와 포지션이 같은 선수를 앞으로 옮깁니다.
export const putMatchingFirst = (players, posKey) => {
  const isMatching = (player) => getPositionGroup(player.position) === getPositionGroup(posKey);
  return [...players.filter(isMatching), ...players.filter((player) => !isMatching(player))];
};

// 등번호 순서로 정렬합니다. 등번호가 없는 용병은 뒤로 갑니다.
export const compareNumbers = (a, b) => (a ?? Infinity) === (b ?? Infinity) ? 0 : (a ?? Infinity) - (b ?? Infinity);

// 골키퍼부터 공격수 순서로 정렬합니다. 알 수 없는 포지션은 가장 뒤로 갑니다.
const getPositionOrder = ({ position }) => {
  const order = POSITION_GROUPS.indexOf(getPositionGroup(position));
  return order === -1 ? POSITION_GROUPS.length : order;
};
export const compareByPosition = (a, b) => getPositionOrder(a) - getPositionOrder(b);
