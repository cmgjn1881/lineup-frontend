import React from 'react';
import { Link } from 'react-router-dom';

// 다가오는 경기가 없을 때의 안내. 경기 일정은 라인업을 저장할 때 입력하므로 새 라인업으로 보냅니다.
// latest: 가장 최근에 만들거나 수정한 라인업 { team, formation }. 라인업이 하나도 없으면 undefined입니다.
const NoMatchCard = ({ team, latest }) => (
  <div className="p-4 rounded-card bg-surface-1">
    <p className="text-lg leading-snug font-bold text-ink">다가오는 경기가 없어요</p>
    <p className="mt-1 text-[13px] leading-4.5 text-ink-3 break-keep">
      경기 일정을 등록하면 D-day와 라인업 진행 상황을
      <br />
      여기서 볼 수 있어요
    </p>
    <Link
      to={`/teams/${team.teamId}/formation`}
      state={{ team }}
      className="mt-3.5 h-10.5 rounded-control bg-white text-black text-sm font-bold flex items-center justify-center transition duration-150 active:scale-98"
    >
      경기 일정 만들기
    </Link>
    {latest && (
      <Link
        to={`/teams/${latest.team.teamId}/formation/${latest.formation.formationId}`}
        state={{ team: latest.team }}
        className="mt-3.5 -mb-4 h-11.5 border-t border-line flex items-center gap-2 text-[13px]"
      >
        <span className="shrink-0 text-ink-3">최근 라인업</span>
        <b className="grow min-w-0 truncate font-semibold text-ink">{latest.formation.name}</b>
        <b className="shrink-0 font-semibold text-accent-text">열기</b>
      </Link>
    )}
  </div>
);

export default NoMatchCard;
