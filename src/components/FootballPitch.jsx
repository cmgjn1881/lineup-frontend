// src/components/FootballPitch.jsx

import React, { forwardRef } from 'react';

const STRIPES = Array.from({ length: 12 }, (_, i) => i);
const STRIPE_HEIGHT = 140 / STRIPES.length;
// SVG 안쪽의 색은 클래스로 주면 공유 이미지에 반영되지 않으므로 속성으로 지정합니다. (captureStyles.js 참고)
const LINE = { fill: 'none', stroke: 'var(--color-chalk)', vectorEffect: 'non-scaling-stroke' };

const FootballPitch = forwardRef(({ children }, ref) => (
  <div
    ref={ref}
    className="relative w-full aspect-2/3 rounded-control overflow-hidden bg-grass-a mx-auto"
    style={{ touchAction: 'pan-y' }} // ⚽️ 모바일에서 피치 배경 스크롤 허용
  >
    <svg viewBox="0 0 100 140" preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden="true">
      {STRIPES.map((i) => (
        <rect
          key={i}
          x="0"
          y={i * STRIPE_HEIGHT}
          width="100"
          height={STRIPE_HEIGHT + 0.2}
          fill={i % 2 ? 'var(--color-grass-b)' : 'var(--color-grass-a)'}
        />
      ))}
      <rect x="4" y="3.5" width="92" height="133" {...LINE} />
      <line x1="4" y1="70" x2="96" y2="70" {...LINE} />
      <ellipse cx="50" cy="70" rx="13" ry="9.3" {...LINE} />
      <circle cx="50" cy="70" r=".8" fill="var(--color-chalk)" />
      {/* 위쪽 페널티 박스 */}
      <rect x="24" y="3.5" width="52" height="20" {...LINE} />
      <rect x="37" y="3.5" width="26" height="7" {...LINE} />
      <path d="M40 23.5 A12 9 0 0 0 60 23.5" {...LINE} />
      {/* 아래쪽 페널티 박스 */}
      <rect x="24" y="116.5" width="52" height="20" {...LINE} />
      <rect x="37" y="129.5" width="26" height="7" {...LINE} />
      <path d="M40 116.5 A12 9 0 0 1 60 116.5" {...LINE} />
    </svg>

    {children}
  </div>
));

export default FootballPitch;
