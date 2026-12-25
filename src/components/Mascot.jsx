import React from 'react';
import mascot from '../assets/mascot.svg';

// 그림 둘레의 빈 공간을 잘라 캐릭터만 보여줍니다. className에는 너비만 지정합니다.
const Mascot = ({ className = '' }) => (
  <span className={`relative block shrink-0 aspect-[256/364] overflow-hidden ${className}`} aria-hidden="true">
    <img src={mascot} alt="" className="absolute w-[200%] max-w-none -left-[54.7%] -top-[27.5%]" />
  </span>
);

export default Mascot;
