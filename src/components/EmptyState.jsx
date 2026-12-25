import React from 'react';
import mascot from '../assets/mascot.svg';

// 목록이 비어 있을 때 보여주는 안내. children에는 버튼을 넣습니다.
const EmptyState = ({ title, description, children }) => (
  <div className="px-8 py-6 flex flex-col items-center text-center">
    {/* 낮은 화면(iPhone SE)에서는 버튼까지 한 화면에 보이도록 줄입니다. */}
    <img src={mascot} alt="" className="size-40 low:size-26" />
    <p className="text-lg leading-6.5 font-semibold text-ink">{title}</p>
    <p className="mt-1.5 text-sm leading-5.5 text-ink-2 whitespace-pre-line">{description}</p>
    {children}
  </div>
);

export default EmptyState;
