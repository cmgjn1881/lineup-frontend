// src/components/FootballPitch.jsx

import React, { forwardRef } from 'react';
import PitchField from './PitchField';

const FootballPitch = forwardRef(({ children, className = 'aspect-2/3', onClick }, ref) => (
  <div
    ref={ref}
    onClick={onClick}
    className={`relative isolate w-full rounded-control overflow-hidden bg-grass-a ${className}`}
    style={{ touchAction: 'pan-y' }} // 잔디를 끌면 화면이 스크롤됩니다.
  >
    <PitchField />

    {children}
  </div>
));

export default FootballPitch;
