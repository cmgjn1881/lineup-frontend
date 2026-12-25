import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Mascot from './Mascot';
import TeamBadge from './TeamBadge';
import UpcomingMatchCard from './UpcomingMatchCard';

const EXAMPLE_TEAM = { name: 'FC 와이즈덕' };

// 예시 경기는 언제 열어도 하루 뒤 오전 8시입니다.
const getExampleMatch = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(8, 0, 0, 0);
  return { matchAt: date.toISOString(), matchPlace: '탄천 풋살장', opponent: '강남 유나이티드', filledQuarters: 3 };
};

// 로그인 전 홈 화면. 예시는 눌리지 않고, 화면 낭독기에서도 읽지 않습니다.
const GuestHome = () => {
  const [exampleMatch] = useState(getExampleMatch);

  return (
    <div className="px-4.5 pt-5 pb-6">
      <h1 className="text-[25px] leading-[1.36] font-bold tracking-[-0.03em] text-ink">
        이번 주 경기,
        <br />
        라인업부터 짜볼까요?
      </h1>
      <p className="mt-2 text-sm leading-[1.55] text-ink-2">로그인하면 팀을 만들고 라인업을 저장할 수 있어요</p>
      <Link
        to="/"
        className="mt-5 h-12 rounded-control bg-white text-black text-body font-bold flex items-center justify-center transition duration-150 active:scale-98"
      >
        로그인하고 시작하기
      </Link>

      <div className="relative mt-26 select-none" inert aria-hidden="true">
        <span className="absolute left-0 -top-6.5 text-[13px] font-semibold text-ink-3">예시</span>
        <div className="opacity-75">
          <UpcomingMatchCard formation={exampleMatch} team={EXAMPLE_TEAM} isExample />
        </div>
        <Mascot className="absolute! right-5 -top-21 w-15.5" />
        <p className="mt-6.5 mb-1 text-title font-bold text-ink opacity-55">내 팀</p>
        <div className="py-3 flex items-center gap-3 mask-linear-180 mask-linear-from-black/55 mask-linear-to-transparent">
          <TeamBadge />
          <div>
            <p className="text-body font-semibold text-ink">{EXAMPLE_TEAM.name}</p>
            <p className="mt-0.5 text-label text-ink-3">라인업 4</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuestHome;
