// src/components/FootballPitch.jsx

import React, { forwardRef } from 'react';
import PitchField from './PitchField';

const FootballPitch = forwardRef(({ children, className = 'w-full' }, ref) => (
  <div
    ref={ref}
    className={`relative aspect-2/3 rounded-control overflow-hidden bg-grass-a mx-auto ${className}`}
    style={{ touchAction: 'pan-y' }} // ⚽️ 모바일에서 피치 배경 스크롤 허용
  >
    <PitchField />

    {children}
  </div>
));

export default FootballPitch;
