import React from 'react';
import { QUARTERS } from '../utils/quarters';
import { ShimmerLine } from './common/Shimmer';

// counts: 쿼터별 배정 인원. 아직 모르면(로딩 중) 넘기지 않습니다.
const QuarterTabs = ({ activeQuarter, counts, onSelect }) => (
  <div className="mt-1.5 mb-2.5 p-0.75 grid grid-cols-4 rounded-control bg-surface-1">
    {QUARTERS.map((quarter) => {
      const isActive = activeQuarter === quarter;
      return (
        <button
          key={quarter}
          type="button"
          onClick={() => onSelect(quarter)}
          aria-pressed={isActive}
          className={`h-11 rounded-[9px] flex flex-col items-center justify-center transition-colors duration-150 ${
            isActive ? 'bg-surface-3' : ''
          }`}
        >
          <span className={`text-body leading-tight font-bold ${isActive ? 'text-ink' : 'text-ink-2'}`}>{quarter}Q</span>
          {counts ? (
            <span className={`text-[10px] leading-tight font-semibold ${isActive ? 'text-accent-text' : 'text-ink-3'}`}>
              {counts[quarter]}명
            </span>
          ) : (
            <ShimmerLine className="h-3.25" barClassName="w-5 h-2" />
          )}
        </button>
      );
    })}
  </div>
);

export default QuarterTabs;
