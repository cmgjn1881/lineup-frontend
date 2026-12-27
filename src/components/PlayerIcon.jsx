// src/components/PlayerIcon.jsx

import React from 'react';
import QuarterBars from './common/QuarterBars';
import Shirt from './Shirt';

// 경기장 위의 선수. 경기장이 낮으면(compact) 작게 그립니다.
// quarters: 이 선수가 출전하는 쿼터 목록. 없으면 출전 막대를 표시하지 않습니다.
// isSelected: 바꿀 선수를 고르는 중인 자리
// isTarget: 고른 선수를 배정할 자리로 누를 수 있는 상태
const PlayerIcon = ({ player, isDragging = false, isTarget = false, isSelected = false, quarters }) => {
  const { name, position, posKey, backNumber, guest, dbPlayerId } = player;

  return (
    <div
      data-player-icon
      className="relative w-16 h-21 compact:w-12 compact:h-15 flex flex-col items-center justify-center cursor-grab select-none"
      draggable="false" // 🔑 브라우저 기본 드래그 동작 방지
    >
      <div className="px-1 rounded-tag bg-black/55 text-[10px] leading-3.5 compact:text-[9px] compact:leading-3 font-semibold text-ink whitespace-nowrap">
        {position}
      </div>
      <Shirt
        number={backNumber || ''}
        isGoalkeeper={posKey === 'GK'}
        isGuest={guest}
        isEmpty={!dbPlayerId}
        className={`w-11 h-11 compact:w-8 compact:h-8 drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)] transition-transform duration-150 ${
          isDragging ? 'scale-115 -translate-y-[3px]' : ''
        } ${isSelected ? 'rounded-full outline-2 outline-accent-text' : ''} ${isTarget ? 'animate-wobble motion-reduce:animate-none rounded-full outline-[1.5px] outline-dashed outline-accent-text' : ''}`}
      />
      <div className="max-w-full px-1 rounded-tag bg-black/55 text-caption leading-4 compact:text-[9.5px] compact:leading-3 font-semibold text-white truncate">
        {name}
      </div>
      {quarters && (
        <QuarterBars isOn={(q) => quarters.includes(q)} label={`${quarters.length}쿼터 출전`} className="mt-0.5 -mb-1.5" />
      )}
    </div>
  );
};

export default PlayerIcon;
