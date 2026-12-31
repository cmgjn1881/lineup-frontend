import React from 'react';
import { SLOT_ZONES_BOUNDS } from '../utils/formationConstants';

// 선수를 끄는 동안, 지금 놓으면 들어갈 구역을 경기장 위에 표시합니다.
const DropZone = ({ posKey }) => {
  const { minX, maxX, minY, maxY } = SLOT_ZONES_BOUNDS[posKey];
  return (
    <div
      data-drop-zone={posKey}
      aria-hidden="true"
      className="absolute rounded-small bg-drop-zone/20 border-[1.5px] border-drop-zone shadow-[0_0_10px] shadow-drop-zone/45 pointer-events-none"
      style={{ left: `${minX}%`, top: `${minY}%`, width: `${maxX - minX}%`, height: `${maxY - minY}%` }}
    />
  );
};

export default DropZone;
