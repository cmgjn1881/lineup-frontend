import React from 'react';
import Shirt from './Shirt';
import PositionTag from './common/PositionTag';
import { getPositionGroup } from '../utils/positions';

const PlayerCard = ({ player, onPlayerClick }) => (
  <div
    onClick={() => onPlayerClick?.(player)}
    className={`flex flex-col items-center gap-1.5 w-24 p-2.5 rounded-control bg-surface-1 shrink-0 transition duration-150 ${
      onPlayerClick ? 'cursor-pointer hover:bg-surface-3 active:scale-98' : ''
    }`}
  >
    <PositionTag position={player.position} />
    <Shirt
      number={player.backNumber || player.number}
      isGoalkeeper={getPositionGroup(player.position) === 'GK'}
      className="w-13 h-13"
    />
    <div className="w-full truncate text-center text-sm font-semibold text-ink">{player.name}</div>
  </div>
);

export default PlayerCard;
