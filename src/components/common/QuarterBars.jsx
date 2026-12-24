import React from 'react';

// 네 칸 = 4쿼터. isOn(쿼터)가 참인 칸을 채웁니다.
const QuarterBars = ({ isOn, label, className = '' }) => (
  <span className={`inline-flex gap-0.5 ${className}`} role="img" aria-label={label}>
    {[1, 2, 3, 4].map((quarter) => (
      <i key={quarter} className={`w-2 h-1 rounded-[1px] ${isOn(quarter) ? 'bg-accent' : 'bg-white/20'}`} />
    ))}
  </span>
);

export default QuarterBars;
