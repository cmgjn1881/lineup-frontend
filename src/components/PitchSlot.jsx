import React from 'react';
import { getSlotTop } from '../utils/formationLayout';
import PlayerIcon from './PlayerIcon';

// 경기장 위의 한 자리. 위치가 바뀌면(불러오기, 자리 교체 등) 새 자리로 미끄러지듯 움직이고, 끄는 동안에는 손을 바로 따라갑니다.
// formation: 이 쿼터의 모든 자리. 골키퍼와 겹치지 않는 높이를 정할 때 씁니다.
// isSwapping: 지금 놓으면 서로 자리가 바뀌는 두 선수
const PitchSlot = ({ player, formation, isDimmed = false, isDragging = false, isSwapping = false, isTarget, isSelected, quarters, ...props }) => (
  <div
    {...props}
    className={`absolute ${isDimmed && !isSwapping ? 'opacity-45' : ''} ${
      isDragging ? '' : 'transition-[left,top] duration-500 ease-spring motion-reduce:transition-none'
    }`}
    style={{
      top: getSlotTop(player, formation),
      left: `${player.x}%`,
      transform: 'translate(-50%, -50%)',
      // 겹치면 위쪽 선수의 이름이 아래 선수의 자리 이름에 가리지 않게 합니다. 드래그 중인 선수는 가장 앞에 둡니다.
      zIndex: isDragging ? 101 : 100 - Math.round(player.y),
      touchAction: 'none', // 끄는 동안 화면이 스크롤되거나 새로고침되지 않게 합니다.
    }}
  >
    <PlayerIcon
      player={player}
      isLifted={isDragging || isSwapping}
      isGlowing={isSwapping}
      isTarget={isTarget}
      isSelected={isSelected}
      quarters={quarters}
    />
  </div>
);

export default PitchSlot;
