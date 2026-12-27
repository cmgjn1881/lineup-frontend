// src/utils/quarters.js

export const QUARTERS = [1, 2, 3, 4];

// 쿼터별 심판 이름의 처음 값
export const EMPTY_REFEREES = Object.fromEntries(QUARTERS.map((quarter) => [quarter, '']));
