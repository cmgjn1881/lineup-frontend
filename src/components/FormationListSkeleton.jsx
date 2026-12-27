import React from 'react';
import { ShimmerLine } from './common/Shimmer';
import FormationCardSkeleton from './FormationCardSkeleton';

// 팀 화면에서 라인업 제목과 목록이 들어올 자리
const FormationListSkeleton = () => (
  <section aria-label="라인업 목록 로딩 중">
    <ShimmerLine className="mt-4 h-11 border-b border-line" barClassName="w-[25%] h-3.25" />
    <div className="pt-4 grid grid-cols-2 gap-x-2.5 gap-y-4">
      {[1, 2, 3, 4].map((key) => (
        <FormationCardSkeleton key={key} />
      ))}
    </div>
  </section>
);

export default FormationListSkeleton;
