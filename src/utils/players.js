// src/utils/players.js

// 서버가 응답한 선수를 화면에서 쓰는 형태로 바꿉니다.
// 서버는 등번호를 응답에서는 number, 요청과 라인업에서는 backNumber로 부르므로 backNumber로 맞춥니다. 용병은 등번호가 없습니다.
export const toPlayer = ({ playerId, number, ...player }) => ({ ...player, id: playerId, backNumber: number });
