// src/utils/positions.js

// 화면에 표시하는 포지션 순서 (FW > MF > DF > GK)
export const POSITION_GROUPS = ['FW', 'MF', 'DF', 'GK'];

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

const getPositionOrder = (position) => {
  const index = POSITION_GROUPS.indexOf(position);
  return index === -1 ? POSITION_GROUPS.length : index; // 알 수 없는 포지션은 가장 뒤로
};

// 자리(posKey)와 포지션이 같은 선수를 앞으로 옮깁니다.
export const putMatchingFirst = (players, posKey) => {
  const isMatching = (player) => getPositionGroup(player.position) === getPositionGroup(posKey);
  return [...players.filter(isMatching), ...players.filter((player) => !isMatching(player))];
};

// 등번호 순서로 정렬합니다. 등번호가 없는 용병은 뒤로 갑니다.
export const compareNumbers = (a, b) => (a ?? Infinity) === (b ?? Infinity) ? 0 : (a ?? Infinity) - (b ?? Infinity);

// 선수 배열의 sort()에 넘기는 비교 함수
export const compareByPosition = (a, b) => getPositionOrder(a.position) - getPositionOrder(b.position);
