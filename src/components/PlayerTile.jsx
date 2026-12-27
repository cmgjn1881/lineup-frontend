import React from 'react';
import QuarterBars from './common/QuarterBars';
import Shirt from './Shirt';
import { getPositionGroup } from '../utils/positions';

// 배정할 선수를 고르는 버튼. quarters는 이 선수가 출전하는 쿼터 목록입니다.
const PlayerTile = ({ player, quarters = [], className = 'bg-surface-1', ...props }) => (
  <button
    type="button"
    {...props}
    className={`h-12.5 pl-2 pr-3 rounded-control flex items-center gap-2 text-left transition-colors duration-150 ${className}`}
  >
    <Shirt
      number={player.backNumber}
      isGoalkeeper={getPositionGroup(player.position) === 'GK'}
      isGuest={player.guest}
      className="w-7.5 h-7.5"
    />
    <span className="min-w-0">
      <span className="block text-[13px] leading-tight font-semibold text-ink truncate">{player.name}</span>
      <span className="mt-0.5 flex items-center gap-1.5 text-[10.5px] leading-tight font-medium text-ink-3">
        {player.position}
        <QuarterBars isOn={(q) => quarters.includes(q)} label={`${quarters.length}쿼터 출전`} />
      </span>
    </span>
  </button>
);

export default PlayerTile;
