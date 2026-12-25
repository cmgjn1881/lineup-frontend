// src/components/FootballPitch.jsx

import React, { forwardRef } from 'react';
import PitchField from './PitchField';

const FootballPitch = forwardRef(({ children, className = 'aspect-2/3', onClick }, ref) => (
  <div
    ref={ref}
    onClick={onClick}
    className={`relative w-full rounded-control overflow-hidden bg-grass-a ${className}`}
    style={{ touchAction: 'pan-y' }} // ⚽️ 모바일에서 피치 배경 스크롤 허용
  >
    <PitchField />

    {children}
  </div>
));

export default FootballPitch;
