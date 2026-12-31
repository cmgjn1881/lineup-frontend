// src/components/PlayerIcon.jsx

import React from 'react';
import QuarterBars from './common/QuarterBars';
import Shirt from './Shirt';

// 경기장 위의 선수. 경기장이 낮으면(compact) 작게 그립니다.
// quarters: 이 선수가 출전하는 쿼터 목록. 없으면 출전 막대를 표시하지 않습니다.
// isLifted: 끌고 있거나 자리가 바뀔 선수라 크게 보이는 상태
// isGlowing: 지금 놓으면 자리가 바뀌는 두 선수를 빛나게 표시
// isSelected: 바꿀 선수를 고르는 중인 자리
// isTarget: 고른 선수를 배정할 자리로 누를 수 있는 상태
const PlayerIcon = ({ player, isLifted = false, isGlowing = false, isTarget = false, isSelected = false, quarters }) => {
  const { name, posKey, backNumber, guest, dbPlayerId } = player;

  return (
    <div
      data-player-icon
      data-swapping={isGlowing || undefined}
      className="relative w-16 h-19 compact:w-12 compact:h-14 flex flex-col items-center justify-center cursor-grab select-none"
      draggable="false" // 브라우저의 기본 드래그를 막습니다.
    >
      {/* 골키퍼는 유니폼으로 구분되므로 자리 이름을 숨겨, 바로 앞의 수비수와 겹치지 않게 합니다. */}
      <div
        className={`px-1 rounded-tag bg-black/55 text-[10px] leading-3.5 compact:text-[9px] compact:leading-3 font-semibold text-ink whitespace-nowrap ${
          posKey === 'GK' && dbPlayerId ? 'opacity-0' : ''
        }`}
      >
        {posKey}
      </div>
      <Shirt
        number={backNumber || ''}
        isGoalkeeper={posKey === 'GK'}
        isGuest={guest}
        isEmpty={!dbPlayerId}
        // 그림 위아래의 빈 공간만큼 글자를 붙여, 위아래 자리의 선수와 겹치지 않게 합니다.
        className={`w-10 h-10 -my-[3px] compact:w-8 compact:h-8 compact:-my-0.5 transition duration-150 ${
          isGlowing ? 'filter-(--filter-swap-glow)' : 'drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]'
        } ${isLifted ? 'scale-115 -translate-y-[3px]' : ''} ${isSelected ? 'rounded-full outline-2 outline-accent-text' : ''} ${isTarget ? 'animate-wobble motion-reduce:animate-none rounded-full outline-[1.5px] outline-dashed outline-accent-text' : ''}`}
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
