import React, { useEffect } from 'react';
import { useHeaderActions } from '../context/HeaderActionsContext.jsx';
import { ShimmerBox, ShimmerLine } from './common/Shimmer';
import PlayerSearch from './PlayerSearch';

// 포지션 필터의 자리. isStill이면 불러오지 못한 상태입니다.
export const PlayerFilterSkeleton = ({ isStill }) =>
  [1, 2, 3, 4].map((key) => (
    <div key={key} className="h-11 flex items-center">
      <ShimmerBox isStill={isStill} className="w-14 h-7.5 rounded-full" />
    </div>
  ));

// 포지션 제목과 선수 여섯 줄의 자리
export const PlayerRowsSkeleton = () => (
  <section className="px-4.5" aria-label="선수 목록 로딩 중">
    <ShimmerLine className="h-6" barClassName="w-[15%] h-2.5" />
    {[1, 2, 3, 4, 5, 6].map((key) => (
      <div key={key} className="py-2.75 flex items-center gap-3">
        <ShimmerBox className="w-9 h-9 rounded-[10px]" />
        <ShimmerLine className="grow h-5" barClassName="w-[45%] h-3" />
      </div>
    ))}
  </section>
);

// 새 탭이나 링크로 바로 열어 팀을 확인하는 동안의 선수 관리 화면
const PlayerListSkeleton = () => {
  const { setTitle } = useHeaderActions();

  useEffect(() => {
    setTitle('선수 관리');
    return () => setTitle(null);
  }, [setTitle]);

  return (
    <>
      <div inert className="pt-1 pb-3">
        <PlayerSearch readOnly />
        <div className="mt-1.5 px-4.5 flex gap-1.5">
          <PlayerFilterSkeleton />
        </div>
      </div>
      <PlayerRowsSkeleton />
    </>
  );
};

export default PlayerListSkeleton;
