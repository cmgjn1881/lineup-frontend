import React from 'react';
import Shirt from './Shirt';

// 팀 이름의 첫 글자를 넣은 유니폼
const TeamBadge = ({ name, size = 'md' }) => (
  <div
    className={`grid place-items-center bg-surface-1 shrink-0 ${
      size === 'lg' ? 'w-15 h-15 rounded-[16px]' : 'w-11 h-11 rounded-control'
    }`}
    aria-hidden="true"
  >
    <Shirt number={name.trim().charAt(0)} className={size === 'lg' ? 'w-10 h-10' : 'w-7.5 h-7.5'} />
  </div>
);

export default TeamBadge;
