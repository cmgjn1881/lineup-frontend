import React from 'react';
import LoadError from './common/LoadError';
import { ShimmerBox } from './common/Shimmer';
import PlayerTile from './PlayerTile';
import RemoveButton from './RemoveButton';

// 현재 쿼터에 배정되지 않은 선수 목록. 선수와 경기장의 자리를 차례로 누르면(순서 무관) 배정됩니다.
// onRetry: 선수 목록을 불러오지 못했을 때만 있습니다.
// selectedSlot: 경기장에서 먼저 고른 자리. 이미 배정된 선수가 있으면 바꾸거나 onRemove로 내립니다.
const UnassignedPlayers = ({
  players,
  loading,
  onRetry,
  pickedId,
  onPick,
  selectedSlot,
  onRemove,
  quartersByPlayer,
  onOpenStatus,
}) => (
  <section aria-label="배정되지 않은 선수">
    <div className="px-4.5 h-11 flex items-center justify-between text-[13px] font-bold text-ink">
      <span>
        배정되지 않은 선수 {!loading && !onRetry && <span className="font-medium text-ink-3">{players.length}명</span>}
      </span>
      <button type="button" onClick={onOpenStatus} className="h-11 flex items-center">
        <span className="h-7 px-3 rounded-full bg-surface-2 font-semibold flex items-center">출전 현황</span>
      </button>
    </div>

    {/* 자리를 고를 때마다 새로 그려 목록의 맨 앞부터 보여줍니다. */}
    <div key={selectedSlot?.id} className="h-12.5 px-4.5 flex gap-2 overflow-x-auto [scrollbar-width:none]">
      {selectedSlot?.dbPlayerId && (
        <RemoveButton onClick={onRemove} className="h-12.5 pl-3 pr-3.5 ring-[1.5px] ring-inset ring-surface-3 text-ink-2" />
      )}
      {loading ? (
        [1, 2, 3].map((key) => <ShimmerBox key={key} className="w-28 h-12.5 rounded-control shrink-0" />)
      ) : onRetry ? (
        <LoadError message="선수 목록을 불러오지 못했어요" onRetry={onRetry} className="self-center shrink-0" />
      ) : players.length === 0 ? (
        <p className="self-center text-[13px] text-ink-3">모든 선수가 이 쿼터에 배정됐어요.</p>
      ) : (
        players.map((player) => {
          const isPicked = player.id === pickedId;
          return (
            <PlayerTile
              key={player.id}
              player={player}
              quarters={quartersByPlayer[player.id]}
              onClick={() => onPick(isPicked ? null : player)}
              aria-pressed={isPicked}
              className={`shrink-0 ${isPicked ? 'bg-accent-soft ring-[1.5px] ring-inset ring-accent' : 'bg-surface-1'}`}
            />
          );
        })
      )}
    </div>
  </section>
);

export default UnassignedPlayers;
