// src/pages/PlayerListPage.jsx

import React, { useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { useApiClient } from '../api/ApiClient';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { Check, Search } from 'lucide-react';
import LoadingOverlay from '../components/common/LoadingOverlay';
import EmptyState from '../components/EmptyState';
import PlayerMenu from '../components/PlayerMenu';
import PlayerSheet from '../components/PlayerSheet';
import Button from '../components/common/Button';
import PositionTag from '../components/common/PositionTag';
import Skeleton from '../components/common/Skeleton';
import TextInput from '../components/common/TextInput';
import Shirt from '../components/Shirt';
import { useHeaderActions } from '../context/HeaderActionsContext.jsx';
import { compareNumbers, getPositionGroup } from '../utils/positions';

const PLAYER_GROUPS = [
  { key: 'GK', label: '골키퍼' },
  { key: 'DF', label: '수비수' },
  { key: 'MF', label: '미드필더' },
  { key: 'FW', label: '공격수' },
  { key: 'GUEST', label: '용병' },
  { key: 'ETC', label: '기타' }, // 알 수 없는 포지션도 목록에서 빠지지 않게 합니다.
];

const getGroupKey = ({ position, guest }) => {
  if (guest) return 'GUEST'; // 용병은 포지션과 관계없이 따로 모읍니다.
  const group = getPositionGroup(position);
  return PLAYER_GROUPS.some(({ key }) => key === group) ? group : 'ETC';
};

const formatNames = (players) => {
  const names = players.slice(0, 3).map(({ name }) => name).join(', ');
  return players.length > 3 ? `${names} 외 ${players.length - 3}명` : names;
};

// 헤더 오른쪽 버튼. isPrimary는 강조색으로 표시합니다.
const HeaderButton = ({ isPrimary = false, ...props }) => (
  <button
    type="button"
    {...props}
    className={`h-11 px-2 font-semibold whitespace-nowrap disabled:opacity-40 ${
      isPrimary ? 'text-body text-accent-text' : 'text-sm text-ink-2 hover:text-ink'
    }`}
  />
);

const PlayerInfo = ({ player }) => (
  <>
    <Shirt
      number={player.backNumber ?? undefined}
      isGoalkeeper={getPositionGroup(player.position) === 'GK'}
      isGuest={player.guest}
      className="w-9 h-9"
    />
    <span className="grow min-w-0 text-body font-semibold text-ink truncate">{player.name}</span>
    <PositionTag position={player.position} />
  </>
);

// 삭제할 선수를 고르는 중에는 어디를 눌러도 체크됩니다.
const SelectablePlayer = ({ player, isSelected, disabled, onToggle }) => (
  <label className="py-2.75 flex items-center gap-3 cursor-pointer select-none">
    <input
      type="checkbox"
      checked={isSelected}
      disabled={disabled}
      onChange={() => onToggle(player.playerId)}
      aria-label={`${player.name} 선택`}
      className="peer sr-only"
    />
    <PlayerInfo player={player} />
    <span
      aria-hidden="true"
      className={`ml-1 size-6 shrink-0 grid place-items-center rounded-small border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-text ${
        isSelected ? 'border-accent bg-accent text-white' : 'border-ink-3'
      }`}
    >
      {isSelected && <Check className="w-4 h-4" strokeWidth={3} />}
    </span>
  </label>
);

const PlayerListPage = ({ teamId }) => {
  const api = useApiClient();
  const { setActions, setTitle } = useHeaderActions();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');

  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 🔑 [핵심 상태] 등록/수정/삭제 공통 상태
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formError, setFormError] = useState('');

  // 🔑 추가·수정 시트의 열림/닫힘 상태
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState(null); // 수정 중인 선수 ID

  const [playersToDelete, setPlayersToDelete] = useState([]); // 삭제할지 확인 중인 선수
  const [isSelecting, setIsSelecting] = useState(false); // 삭제할 선수를 고르는 중
  const [selectedIds, setSelectedIds] = useState([]);

  // 💡 팀 목록 조회 로직 (유지)
  const fetchPlayers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getTeamPlayers(teamId);
      // 💡 [수정] API 응답 데이터의 'number' 속성을 'backNumber'로 매핑하여 데이터 일관성을 맞춥니다.
      const playersWithConsistentData = res.data.map((player) => ({
        ...player,
        backNumber: player.number,
      }));
      setPlayers(playersWithConsistentData);
    } catch (err) {
      setError(err.response?.data?.message || '선수 목록을 불러오는 데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  }, [api, teamId]);

  // 💡 [핵심] 등록 및 수정 공통 처리 함수
  const handleFormSubmit = async (formData) => {
    setFormError('');
    setIsSubmitting(true);

    // API 요청 바디 형태 조정
    const playerPayload = {
      name: formData.name,
      position: formData.position.toUpperCase(),
      backNumber: formData.backNumber, // 용병은 undefined라 요청에서 빠집니다.
    };

    // 💡 [수정] editingPlayer 객체의 'id' 대신 'playerId'를 사용합니다.
    const playerId = editingPlayer?.playerId;

    try {
      if (playerId) {
        // 🔑 수정 API 호출
        await api.updatePlayer(teamId, playerId, playerPayload);
        toast.success(`${formData.name} 선수가 수정되었습니다.`);
      } else {
        // 🔑 등록 API 호출
        await api.createPlayer(teamId, { ...playerPayload, guest: formData.guest });
        toast.success(`${formData.name} 선수가 등록되었습니다.`);
      }

      // 성공 후 폼 닫기 및 목록 새로고침
      handleFormCancel();
      fetchPlayers();
    } catch (err) {
      const errorMessage = err.response?.data?.message || `선수 ${playerId ? '수정' : '등록'}에 실패했습니다.`;
      setFormError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    const targets = playersToDelete;
    setPlayersToDelete([]);
    setIsDeleting(true);

    try {
      await api.deletePlayers(teamId, targets.map(({ playerId }) => playerId));
      toast.success(
        targets.length === 1 ? `${targets[0].name} 선수를 삭제했습니다.` : `선수 ${targets.length}명을 삭제했습니다.`
      );
      stopSelecting();
    } catch (err) {
      toast.error(err.response?.data?.message || '선수 삭제에 실패했습니다. (권한 확인)');
    }
    // 다른 기기에서 이미 지운 선수 때문에 실패했을 수도 있으므로 항상 다시 불러옵니다.
    await fetchPlayers();
    setIsDeleting(false);
  };

  const stopSelecting = () => {
    setIsSelecting(false);
    setSelectedIds([]);
  };

  const togglePlayer = (playerId) =>
    setSelectedIds((prev) => (prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId]));

  // 수정 버튼 클릭 시
  const handleEditClick = (player) => {
    setEditingPlayer(player); // 수정 모드 + 선수 정보 전달
    setFormError('');
    setIsSheetOpen(true);
  };

  // 등록 버튼 클릭 시
  const handleCreateClick = () => {
    setEditingPlayer(null); // 등록 모드
    setFormError('');
    setIsSheetOpen(true);
  };

  // 폼 닫기 공통 함수 (등록/수정 취소 시 호출)
  const handleFormCancel = () => {
    setIsSheetOpen(false);
    setEditingPlayer(null);
    setFormError('');
  };

  // ... (useEffect 유지) ...
  useEffect(() => {
    if (teamId) {
      fetchPlayers();
    }
  }, [teamId, fetchPlayers]);

  const isEmpty = !loading && !error && players.length === 0;

  const isFirstLoading = loading && players.length === 0;

  // 선수가 없을 때의 안내에는 용병 필터를 보여주지 않습니다.
  const isFilterVisible = (group) =>
    group.key === 'GUEST' ? players.length > 0 : group.key !== 'ETC' || group.players.length > 0;

  const keyword = search.trim().toLowerCase();
  const groups = PLAYER_GROUPS.map((group) => ({ ...group, players: players.filter((p) => getGroupKey(p) === group.key) }));
  const visibleGroups = groups
    .filter(({ key }) => filter === 'ALL' || filter === key)
    .map((group) => ({
      ...group,
      players: group.players
        .filter(({ name, backNumber }) => name.toLowerCase().includes(keyword) || String(backNumber) === keyword)
        .sort((a, b) => compareNumbers(a.backNumber, b.backNumber)),
    }))
    .filter((group) => group.players.length > 0);

  // 검색이나 필터를 바꿔도 고른 선수는 유지하고, '모두 선택'은 지금 보이는 선수에게만 적용합니다.
  const selectedPlayers = players.filter(({ playerId }) => selectedIds.includes(playerId));
  const visibleIds = visibleGroups.flatMap((group) => group.players.map(({ playerId }) => playerId));
  const isAllSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

  const toggleAll = () =>
    setSelectedIds((prev) => [...prev.filter((id) => !visibleIds.includes(id)), ...(isAllSelected ? [] : visibleIds)]);

  // toggleAll은 매번 새로 만들어지므로, 헤더를 계속 다시 그리지 않도록 ref로 최신 함수를 부릅니다.
  const toggleAllRef = useRef(toggleAll);
  useEffect(() => {
    toggleAllRef.current = toggleAll;
  });

  const hasPlayers = players.length > 0;
  const canSelect = visibleIds.length > 0;

  // 헤더에 제목과 버튼을 표시합니다. 선수가 없으면 본문에 추가 버튼이 있으므로 헤더에서는 숨깁니다.
  useEffect(() => {
    setTitle('선수 관리');
    setActions(
      isEmpty ? null : isSelecting ? (
        <>
          <HeaderButton onClick={() => toggleAllRef.current()} disabled={isDeleting || !canSelect}>
            {isAllSelected ? '모두 해제' : '모두 선택'}
          </HeaderButton>
          <HeaderButton onClick={stopSelecting} disabled={isDeleting}>
            취소
          </HeaderButton>
        </>
      ) : (
        <>
          {hasPlayers && (
            <HeaderButton onClick={() => setIsSelecting(true)} disabled={isDeleting || !canSelect}>
              선택
            </HeaderButton>
          )}
          <HeaderButton isPrimary onClick={handleCreateClick}>
            추가
          </HeaderButton>
        </>
      )
    );
    return () => {
      setTitle(null);
      setActions(null);
    };
  }, [setTitle, setActions, isEmpty, hasPlayers, canSelect, isSelecting, isAllSelected, isDeleting]);

  return (
    <div className={isSelecting ? 'pb-24' : 'pb-6'}>
      <LoadingOverlay
        isActive={isSubmitting}
        mainText={editingPlayer?.playerId ? '선수 정보 수정 중...' : '새 선수 등록 중...'}
        subText="잠시만 기다려주세요."
      />
      <LoadingOverlay
        isActive={isDeleting}
        mainText="선수 삭제 중..."
        subText="선택하신 선수를 팀에서 제외하고 있습니다."
      />

      {/* 스크롤해도 검색과 필터는 위에 고정됩니다. */}
      <div className="sticky top-0 z-5 bg-canvas pt-1 pb-3">
        <div className="mx-4.5 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-3" aria-hidden="true" />
          <TextInput
            type="search"
            className="h-10.5 pl-9"
            placeholder="이름, 등번호로 검색"
            aria-label="선수 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="mt-1.5 px-4.5 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {[{ key: 'ALL', label: '전체', players }, ...groups.filter(isFilterVisible)].map(
            ({ key, label, players: groupPlayers }) => (
              // 보이는 칩보다 위아래로 넓게 눌리도록 버튼 높이를 44px로 둡니다.
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
                className="h-11 flex items-center shrink-0"
              >
                <span
                  className={`h-7.5 px-3 rounded-full flex items-center text-[13px] font-semibold whitespace-nowrap transition-colors duration-150 ${
                    filter === key ? 'bg-white text-black' : 'bg-surface-2 text-ink-2'
                  }`}
                >
                  {['ALL', 'GUEST', 'ETC'].includes(key) ? label : key} {groupPlayers.length}
                </span>
              </button>
            )
          )}
        </div>
      </div>

      {error ? (
        <div className="px-4.5 py-10 text-center">
          <p className="text-sm text-ink-2">{error}</p>
          <Button variant="secondary" onClick={fetchPlayers} className="mt-4 mx-auto">
            다시 시도
          </Button>
        </div>
      ) : isFirstLoading ? (
        <div className="px-4.5" aria-label="선수 목록 로딩 중">
          {[1, 2, 3, 4, 5, 6].map((key) => (
            <div key={key} className="py-2.5 flex items-center gap-3">
              <Skeleton className="w-9 h-9 rounded-control" />
              <Skeleton className="w-24 h-3 rounded-tag" />
            </div>
          ))}
        </div>
      ) : isEmpty ? (
        <EmptyState
          title="선수를 등록해 주세요"
          description={'등번호와 포지션을 등록하면\n라인업 보드에 유니폼으로 나와요'}
        >
          <Button variant="neutral" onClick={handleCreateClick} className="mt-6 h-12 w-full">
            선수 추가
          </Button>
        </EmptyState>
      ) : visibleGroups.length === 0 ? (
        <p className="py-12 text-center text-sm text-ink-2">조건에 맞는 선수가 없습니다.</p>
      ) : (
        visibleGroups.map(({ key, label, players: groupPlayers }) => (
          <section key={key} className="px-4.5 pb-3">
            <h2 className="pt-1 text-[13px] font-semibold text-ink-3">
              {label} {groupPlayers.length}
            </h2>
            {groupPlayers.map((player) =>
              isSelecting ? (
                <SelectablePlayer
                  key={player.playerId}
                  player={player}
                  isSelected={selectedIds.includes(player.playerId)}
                  disabled={isDeleting}
                  onToggle={togglePlayer}
                />
              ) : (
                <div key={player.playerId} className="flex items-center">
                  {/* 점 세 개 버튼을 뺀 영역을 누르면 바로 수정합니다. */}
                  <button
                    type="button"
                    onClick={() => handleEditClick(player)}
                    aria-label={`${player.name} 수정`}
                    className="grow min-w-0 py-2.75 flex items-center gap-3 text-left transition duration-150 active:opacity-70"
                  >
                    <PlayerInfo player={player} />
                  </button>
                  <div className="-mr-3">
                    <PlayerMenu
                      playerName={player.name}
                      onEdit={() => handleEditClick(player)}
                      onDelete={() => setPlayersToDelete([player])}
                    />
                  </div>
                </div>
              )
            )}
          </section>
        ))
      )}
      {/* 열 때마다 새로 마운트하여 이전 입력값이 남지 않도록 합니다. */}
      {isSheetOpen && (
        <PlayerSheet
          player={editingPlayer}
          onClose={handleFormCancel}
          onSubmit={handleFormSubmit}
          isSubmitting={isSubmitting}
          error={formError}
        />
      )}

      {isSelecting && (
        <div className="fixed inset-x-0 bottom-5 z-10 md:max-w-md md:mx-auto px-4.5 pointer-events-none">
          <Button
            variant="danger"
            onClick={() => setPlayersToDelete(selectedPlayers)}
            disabled={selectedPlayers.length === 0 || isDeleting}
            className="w-full pointer-events-auto shadow-[0_6px_20px_rgba(0,0,0,0.5)] disabled:opacity-100 disabled:bg-surface-3 disabled:text-ink-3"
          >
            {isDeleting
              ? '삭제 중...'
              : selectedPlayers.length > 0
                ? `${selectedPlayers.length}명 삭제`
                : '삭제할 선수를 선택하세요'}
          </Button>
        </div>
      )}

      <ConfirmDialog
        isOpen={playersToDelete.length > 0}
        onClose={() => setPlayersToDelete([])}
        onConfirm={handleConfirmDelete}
        title={playersToDelete.length > 1 ? `선수 ${playersToDelete.length}명 삭제` : '선수 삭제'}
        message={`${formatNames(playersToDelete)} 선수를 삭제할까요?\n저장된 라인업에서도 함께 빠지고, 되돌릴 수 없습니다.`}
        confirmText="삭제"
      />
    </div>
  );
};

export default PlayerListPage;
