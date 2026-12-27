import React from 'react';
import PitchField from './PitchField';
import Shirt from './Shirt';

// 1쿼터 배치를 작게 보여줍니다. points의 좌표는 0~1000이고, 용병은 backNumber가 없습니다.
const FormationThumbnail = ({ points = [], className = '', shirtClassName = 'w-[19%]' }) => (
  <div className={`relative aspect-2/3 overflow-hidden bg-grass-a ${className}`} aria-hidden="true">
    <PitchField />
    {points.map(({ coordX, coordY, backNumber, position }) => (
      <div
        key={`${coordX}-${coordY}-${backNumber}`}
        className={`absolute -translate-x-1/2 -translate-y-1/2 ${shirtClassName}`}
        style={{ left: `${coordX / 10}%`, top: `${coordY / 10}%` }}
      >
        <Shirt number={backNumber} isGoalkeeper={position === 'GK'} isGuest={backNumber == null} className="block w-full" />
      </div>
    ))}
  </div>
);

export default FormationThumbnail;
