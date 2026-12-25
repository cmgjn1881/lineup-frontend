import React from 'react';
import { Link } from 'react-router-dom';
import QuarterBars from './common/QuarterBars';
import { formatMatchDate, getDDay } from '../utils/matchInfo';

// isExample이면 라인업을 여는 버튼을 뺍니다.
const UpcomingMatchCard = ({ formation, team, isExample = false }) => {
  const { formationId, name, matchAt, matchPlace, opponent, filledQuarters = 0 } = formation;
  const isComplete = filledQuarters >= 4;

  return (
    <div className="p-4 rounded-card bg-surface-1">
      <div className="flex items-center gap-1.5">
        <span className="inline-flex items-center h-4.75 px-1.5 rounded-tag bg-accent-soft text-caption font-bold text-accent-text">
          {getDDay(matchAt)}
        </span>
        <span className="text-[13px] text-ink-2">{formatMatchDate(matchAt)}</span>
      </div>
      <p className="mt-2 text-[19px] leading-snug font-bold tracking-tight text-ink break-keep">
        {opponent ? `vs ${opponent}` : name}
      </p>
      <p className="mt-0.5 text-label text-ink-3">{[matchPlace, team.name].filter(Boolean).join(' · ')}</p>

      <div className="mt-3.5 pt-3.5 border-t border-line flex items-center gap-2 text-[13px] text-ink-2">
        라인업
        {/* 목록에는 작성한 쿼터의 개수만 있으므로 앞에서부터 채웁니다. */}
        <QuarterBars isOn={(quarter) => quarter <= filledQuarters} label={`4쿼터 중 ${filledQuarters}쿼터 작성`} />
        <b className="font-semibold text-ink">{filledQuarters}/4쿼터</b>
      </div>

      {!isExample && (
        <Link
          to={`/teams/${team.teamId}/formation/${formationId}`}
          state={{ team }}
          className="mt-3.5 h-10.5 rounded-control bg-white text-black text-sm font-bold flex items-center justify-center transition duration-150 active:scale-98"
        >
          {isComplete ? '라인업 보기' : '라인업 이어서 짜기'}
        </Link>
      )}
    </div>
  );
};

export default UpcomingMatchCard;
