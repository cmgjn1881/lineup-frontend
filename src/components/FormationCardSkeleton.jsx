import React from 'react';
import { ShimmerBox, ShimmerLine } from './common/Shimmer';

// 라인업 카드 한 칸의 자리. ref는 화면에 가까워졌는지 확인할 때 씁니다.
const FormationCardSkeleton = ({ ref }) => (
  <div ref={ref}>
    <ShimmerBox className="aspect-2/3 rounded-control" />
    <ShimmerLine className="mt-2 h-5" barClassName="w-[80%] h-2.75" />
    <ShimmerLine className="mt-0.5 h-4.5" barClassName="w-[55%] h-2.5" />
  </div>
);

export default FormationCardSkeleton;
