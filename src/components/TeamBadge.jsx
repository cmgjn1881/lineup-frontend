import React from 'react';
import Shirt from './Shirt';

// 팀 이름 옆에 보여주는 유니폼. 글자는 모든 팀이 같습니다.
const TeamBadge = ({ size = 'md' }) => (
  <div
    className={`grid place-items-center bg-surface-1 shrink-0 ${
      size === 'lg' ? 'w-15 h-15 rounded-[16px]' : 'w-11 h-11 rounded-control'
    }`}
    aria-hidden="true"
  >
    <Shirt number="FC" isTeam className={size === 'lg' ? 'w-10 h-10' : 'w-7.5 h-7.5'} />
  </div>
);

export default TeamBadge;
