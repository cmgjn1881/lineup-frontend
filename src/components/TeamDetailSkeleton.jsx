import React from 'react';
import { ShimmerLine } from './common/Shimmer';
import FormationListSkeleton from './FormationListSkeleton';
import TeamBadge from './TeamBadge';

// 새 탭이나 링크로 바로 열어 팀 이름도 아직 모를 때의 팀 화면
const TeamDetailSkeleton = () => (
  <div className="px-4.5 pb-24">
    <div className="pt-1 flex items-center gap-3.5">
      <TeamBadge size="lg" />
      <div className="grow">
        <ShimmerLine className="h-7.25" barClassName="w-[45%] h-4.25" />
        <ShimmerLine className="h-5" barClassName="w-[60%] h-2.5" />
      </div>
    </div>
    <div className="mt-4 h-10.5 rounded-control bg-surface-2 text-sm font-bold text-ink flex items-center justify-center">
      선수 관리
    </div>
    <FormationListSkeleton />
  </div>
);

export default TeamDetailSkeleton;
