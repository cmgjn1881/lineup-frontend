// src/components/PlayerListPanel.jsx

import React from 'react';
import { Loader2 } from 'lucide-react';
import PlayerCard from './PlayerCard';

const PlayerListPanel = ({ allPlayers, onPlayerClick, loading }) => (
  <div className="mt-1">
    <p className="mb-3 text-sm text-ink-2">선수 목록 ({allPlayers.length}명)</p>

    {loading ? (
      <div className="flex justify-center items-center py-4 text-sm text-ink-2">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        선수 목록을 불러오는 중...
      </div>
    ) : allPlayers.length === 0 ? (
      <p className="text-sm text-ink-2 text-center py-4">등록된 선수가 없습니다.</p>
    ) : (
      // 화면 가장자리까지 가로로 스크롤됩니다.
      <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1">
        {allPlayers.map((player) => (
          <PlayerCard key={player.id} player={player} onPlayerClick={onPlayerClick} />
        ))}
      </div>
    )}
  </div>
);

export default PlayerListPanel;
