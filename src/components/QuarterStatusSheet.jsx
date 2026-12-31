import React from 'react';
import BottomSheet from './common/BottomSheet';
import LoadError from './common/LoadError';
import PositionTag from './common/PositionTag';
import Shirt from './Shirt';
import { compareNumbers, getPositionGroup } from '../utils/positions';
import { QUARTERS } from '../utils/quarters';

const ROW = 'px-4.5 grid grid-cols-[30px_1fr_34px_repeat(4,22px)] gap-1.5 items-center';

const Stat = ({ label, value, unit = '' }) => (
  <span>
    {label} <b className="text-ink">{value}</b>
    {unit}
  </span>
);

// 선수별 출전 쿼터를 아래에서 올라오는 시트로 보여줍니다. 많이 뛴 선수가 위에 옵니다.
// onRetry: 선수 목록을 불러오지 못했을 때만 있습니다.
const QuarterStatusSheet = ({ players, onRetry, quartersByPlayer, onClose }) => {
  const rows = players
    .map((player) => ({ ...player, quarters: quartersByPlayer[player.id] ?? [] }))
    .sort((a, b) => b.quarters.length - a.quarters.length || compareNumbers(a.backNumber, b.backNumber));

  // 평균, 최소, 최대는 한 쿼터라도 뛰는 선수로만 계산합니다. 아무도 없으면 0입니다.
  const playingCounts = rows.map((player) => player.quarters.length).filter((count) => count > 0);
  const average = playingCounts.reduce((sum, count) => sum + count, 0) / (playingCounts.length || 1);

  return (
    <BottomSheet title="출전 현황" onClose={onClose} backdropLabel="출전 현황 닫기" className="max-h-[82%]">
      {onRetry ? (
        <LoadError message="선수 목록을 불러오지 못했어요" onRetry={onRetry} />
      ) : rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-ink-2">등록된 선수가 없습니다.</p>
      ) : (
        <>
          <div className="px-4.5 pt-1 pb-4 flex gap-4.5 text-[13px] text-ink-3">
            <Stat label="평균" value={average.toFixed(1)} unit="쿼터" />
            <Stat label="최소" value={playingCounts.length > 0 ? Math.min(...playingCounts) : 0} />
            <Stat label="최대" value={Math.max(0, ...playingCounts)} />
          </div>
          <div className={`${ROW} pb-1.5 border-b border-line text-caption font-semibold text-ink-3`}>
            <span className="text-center">No</span>
            <span>이름</span>
            <span>포지션</span>
            {QUARTERS.map((quarter) => (
              <span key={quarter} className="text-center">
                {quarter}Q
              </span>
            ))}
          </div>
          <ul className="overflow-y-auto overscroll-contain pb-6">
            {rows.map((player) => (
              <li key={player.id} className={`${ROW} py-2`}>
                <span className="font-number font-bold text-[17px] text-center text-ink-2">
                  {player.guest ? (
                    <Shirt isGuest isGoalkeeper={getPositionGroup(player.position) === 'GK'} className="w-5 h-5 mx-auto" />
                  ) : (
                    player.backNumber
                  )}
                </span>
                <span className="text-sm font-semibold text-ink truncate">{player.name}</span>
                <PositionTag position={player.position} />
                {QUARTERS.map((quarter) => {
                  const isPlaying = player.quarters.includes(quarter);
                  return (
                    <span
                      key={quarter}
                      role="img"
                      aria-label={`${quarter}쿼터 ${isPlaying ? '출전' : '미출전'}`}
                      className={`h-5.5 rounded-tag ${isPlaying ? 'bg-accent' : 'bg-surface-3'}`}
                    />
                  );
                })}
              </li>
            ))}
          </ul>
        </>
      )}
    </BottomSheet>
  );
};

export default QuarterStatusSheet;
