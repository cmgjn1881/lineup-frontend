import React from 'react';
import { ShimmerBox, ShimmerLine } from './common/Shimmer';

// 다가오는 경기 카드의 자리. isStill이면 불러오지 못한 상태입니다.
const UpcomingMatchSkeleton = ({ isStill = false }) => (
  <section aria-label={isStill ? '다가오는 경기를 불러오지 못함' : '다가오는 경기 로딩 중'}>
    <ShimmerLine isStill={isStill} className="my-3 h-6" barClassName="w-[30%] h-3.25" />
    <div className="p-4 rounded-card bg-surface-1">
      <ShimmerLine isStill={isStill} className="h-4.5" barClassName="w-[35%] h-2.5" />
      <ShimmerLine isStill={isStill} className="mt-2 h-6.5" barClassName="w-[60%] h-3.75" />
      <ShimmerLine isStill={isStill} className="mt-0.75 h-4.25" barClassName="w-[45%] h-2.5" />
      <ShimmerBox isStill={isStill} className="mt-3.5 h-10.5 rounded-control" />
    </div>
  </section>
);

export default UpcomingMatchSkeleton;
