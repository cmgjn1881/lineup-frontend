import React from 'react';
import BottomSheet from './common/BottomSheet';
import LoadError from './common/LoadError';
import PlayerTile from './PlayerTile';
import RemoveButton from './RemoveButton';

// 낮은 화면에서 자리를 눌렀을 때, 배정되지 않은 선수를 골라 배정하거나 교체합니다.
// onRetry: 선수 목록을 불러오지 못했을 때만 있습니다.
const SlotSheet = ({ slot, players, loading, onRetry, quartersByPlayer, onSelect, onRemove, onClose }) => {
  const isFilled = !!slot.dbPlayerId;

  const getMessage = () => {
    if (loading) return '선수를 불러오는 중...';
    if (players.length === 0) return '배정되지 않은 선수가 없어요.';
    return isFilled ? '바꿀 선수를 눌러주세요' : '이 자리에 넣을 선수를 눌러주세요';
  };

  return (
    <BottomSheet
      title={isFilled ? `${slot.posKey} · ${slot.name}` : slot.posKey}
      onClose={onClose}
      backdropLabel="선수 배정 닫기"
      backdropClassName="bg-black/35"
      className="max-h-[55%]"
    >
      <div className="px-4.5 pb-3 min-h-8 flex items-center justify-between gap-3 text-[13px] text-ink-2">
        {onRetry && !loading ? (
          <LoadError message="선수 목록을 불러오지 못했어요" onRetry={onRetry} className="" />
        ) : (
          <p role="status">{getMessage()}</p>
        )}
        {isFilled && <RemoveButton onClick={onRemove} className="h-9 px-3 bg-surface-3 text-ink" />}
      </div>
      <div className="px-4.5 pb-5 grid grid-cols-2 gap-2 overflow-y-auto overscroll-contain">
        {players.map((player) => (
          <PlayerTile
            key={player.id}
            player={player}
            quarters={quartersByPlayer[player.id]}
            onClick={() => onSelect(player)}
            className="bg-surface-2"
          />
        ))}
      </div>
    </BottomSheet>
  );
};

export default SlotSheet;
