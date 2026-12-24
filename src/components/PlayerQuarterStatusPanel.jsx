// src/components/PlayerQuarterStatusPanel.jsx

import React, { useMemo } from 'react';
import { UserCheck } from 'lucide-react';
import PositionTag from './common/PositionTag';
import { compareByPosition } from '../utils/positions';

const PlayerQuarterStatusPanel = ({ formationsByQuarter, teamPlayers, isOpen }) => {
  // 1. 선수별 쿼터 배정 정보를 계산하는 로직
  const playerQuarterAssignments = useMemo(() => {
    const assignments = {};

    // 모든 팀 선수를 순회하며 초기화
    teamPlayers.forEach((player) => {
      assignments[player.id] = {
        ...player,
        quarters: [],
      };
    });

    // 모든 쿼터의 포메이션 데이터를 순회
    for (const quarter in formationsByQuarter) {
      const formation = formationsByQuarter[quarter];
      formation.forEach((slot) => {
        if (slot.dbPlayerId && assignments[slot.dbPlayerId]) {
          assignments[slot.dbPlayerId].quarters.push(quarter);
          // [수정] 포메이션에 배치된 선수의 최신 정보(등번호, 포지션)를 패널에 반영합니다.
          if (slot.backNumber) {
            assignments[slot.dbPlayerId].backNumber = slot.backNumber;
          }
        }
      });
    }

    // [개선] Object.values를 한 번만 호출하고, map과 sort를 체이닝하여 가독성을 높입니다.
    return Object.values(assignments)
      .map((player) => ({
        ...player,
        // 각 선수의 quarters 배열을 오름차순으로 정렬합니다.
        quarters: player.quarters.sort((a, b) => a - b),
      }))
      .sort((a, b) => {
        // 1. 쿼터 수에 따라 내림차순 정렬 (주 정렬 기준)
        if (b.quarters.length !== a.quarters.length) {
          return b.quarters.length - a.quarters.length;
        }
        // 2. 쿼터 수가 같으면 포지션 순서에 따라 정렬 (2차 정렬 기준)
        return compareByPosition(a, b);
      });
  }, [formationsByQuarter, teamPlayers]);

  return (
    <div
      className={`absolute top-0 right-0 h-full w-[60%] sm:max-w-2xs bg-surface-1 z-30 transform transition-transform duration-300 ease-in-out ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <div className="p-4 flex flex-col h-full">
        {/* 헤더: 제목과 닫기 버튼 */}
        <div className="flex justify-between items-center mb-4 pb-2 border-b border-line">
          <h3 className="text-lg font-bold text-ink flex items-center">
            <UserCheck className="w-5 h-5 mr-2 text-accent-text" />
            선수별 쿼터 현황
          </h3>
        </div>

        {/* 선수 목록 (스크롤 가능) */}
        <div className="grow overflow-y-auto">
          {playerQuarterAssignments.map((player) => (
            <div key={player.id} className="mb-2 p-2 rounded-small">
              {/* 등번호, 포지션, 이름을 함께 표시하도록 UI 개선 */}
              <div className="flex items-center space-x-2">
                <span className="font-number text-base text-ink-2 w-6 text-right">
                  {player.backNumber || player.number || '?'}
                </span>
                <PositionTag position={player.position} />
                <p className="text-body font-semibold text-ink truncate">{player.name}</p>
                <span className="text-label text-ink-3 shrink-0">({player.quarters.length}쿼터)</span>
              </div>
              <p className="mt-1 text-label text-ink-2">
                배정된 쿼터: {player.quarters.length > 0 ? player.quarters.join('Q, ') + 'Q' : '없음'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PlayerQuarterStatusPanel;
