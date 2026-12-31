// src/utils/quarters.js

import { compareNumbers } from './positions';

export const QUARTERS = [1, 2, 3, 4];

// 쿼터별 심판 이름의 처음 값
export const EMPTY_REFEREES = Object.fromEntries(QUARTERS.map((quarter) => [quarter, '']));

// 쿼터별 배치를 선수별로 모읍니다. rows의 positions는 { 쿼터: 서는 자리 }이고, 등번호 순서로 정렬합니다.
export const getPlayingTable = (playersByQuarter) => {
  const quarters = QUARTERS.filter((quarter) => playersByQuarter[quarter]?.length > 0);
  const rows = new Map();
  quarters.forEach((quarter) =>
    playersByQuarter[quarter].forEach((player) => {
      if (!rows.has(player.dbPlayerId)) rows.set(player.dbPlayerId, { player, positions: {} });
      rows.get(player.dbPlayerId).positions[quarter] = player.posKey;
    })
  );
  return { quarters, rows: [...rows.values()].sort((a, b) => compareNumbers(a.player.backNumber, b.player.backNumber)) };
};
