import React from 'react';
import QuarterBars from './common/QuarterBars';
import Shirt from './Shirt';
import Skeleton from './common/Skeleton';
import { getPositionGroup } from '../utils/positions';

// 현재 쿼터에 배정되지 않은 선수 목록. 선수를 고른 뒤 경기장의 자리를 누르면 배정됩니다.
const UnassignedPlayers = ({ players, loading, pickedId, onPick, quartersByPlayer, onOpenStatus }) => (
  <section aria-label="배정되지 않은 선수">
    <div className="px-4.5 h-11 flex items-center justify-between text-[13px] font-bold text-ink">
      <span>
        배정되지 않은 선수 {!loading && <span className="font-medium text-ink-3">{players.length}명</span>}
      </span>
      <button type="button" onClick={onOpenStatus} className="h-11 flex items-center">
        <span className="h-7 px-3 rounded-full bg-surface-2 font-semibold flex items-center">출전 현황</span>
      </button>
    </div>

    <div className="h-12.5 px-4.5 flex gap-2 overflow-x-auto [scrollbar-width:none]">
      {loading ? (
        [1, 2, 3].map((key) => <Skeleton key={key} className="w-28 h-12.5 rounded-control shrink-0" />)
      ) : players.length === 0 ? (
        <p className="self-center text-[13px] text-ink-3">모든 선수가 이 쿼터에 배정됐어요.</p>
      ) : (
        players.map((player) => {
          const quarters = quartersByPlayer[player.id] ?? [];
          const isPicked = player.id === pickedId;
          return (
            <button
              key={player.id}
              type="button"
              onClick={() => onPick(isPicked ? null : player)}
              aria-pressed={isPicked}
              className={`h-12.5 pl-2 pr-3 rounded-control flex items-center gap-2 text-left shrink-0 transition-colors duration-150 ${
                isPicked ? 'bg-accent-soft ring-[1.5px] ring-inset ring-accent' : 'bg-surface-1'
              }`}
            >
              <Shirt
                number={player.number}
                isGoalkeeper={getPositionGroup(player.position) === 'GK'}
                className="w-7.5 h-7.5"
              />
              <span>
                <span className="block text-[13px] leading-tight font-semibold text-ink">{player.name}</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[10.5px] leading-tight font-medium text-ink-3">
                  {player.position}
                  <QuarterBars isOn={(q) => quarters.includes(q)} label={`${quarters.length}쿼터 출전`} />
                </span>
              </span>
            </button>
          );
        })
      )}
    </div>
  </section>
);

export default UnassignedPlayers;
