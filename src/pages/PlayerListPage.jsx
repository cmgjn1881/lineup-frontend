// src/pages/PlayerListPage.jsx

import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useApiClient } from '../api/ApiClient';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { CircleX, Edit, Search } from 'lucide-react';
import LoadingOverlay from '../components/common/LoadingOverlay';
import EmptyState from '../components/EmptyState';
import PlayerFormModal from '../components/PlayerFormModal';
import Button from '../components/common/Button';
import Skeleton from '../components/common/Skeleton';
import TextInput from '../components/common/TextInput';
import Shirt from '../components/Shirt';
import { useHeaderActions } from '../context/HeaderActionsContext.jsx';
import { getPositionGroup } from '../utils/positions';

const PLAYER_GROUPS = [
  { key: 'GK', label: '골키퍼' },
  { key: 'DF', label: '수비수' },
  { key: 'MF', label: '미드필더' },
  { key: 'FW', label: '공격수' },
  { key: 'ETC', label: '기타' }, // 알 수 없는 포지션도 목록에서 빠지지 않게 합니다.
];

const getGroupKey = ({ position }) => {
  const group = getPositionGroup(position);
  return PLAYER_GROUPS.some(({ key }) => key === group) ? group : 'ETC';
};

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
  const [isDeleting, setIsDeleting] = useState(null);
  const [formError, setFormError] = useState('');

  // 🔑 폼 모달의 열림/닫힘 상태
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState(null); // 수정 중인 선수 ID

  // 💡 [추가] 삭제 확인 다이얼로그 상태
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [playerToDelete, setPlayerToDelete] = useState(null); // { id, name }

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
      backNumber: parseInt(formData.backNumber),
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
        await api.createPlayer(teamId, playerPayload);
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

  const handleDeleteClick = (playerId, playerName) => {
    setPlayerToDelete({ id: playerId, name: playerName });
    setIsConfirmOpen(true);
  };

  // 💡 [추가] 삭제 로직
  const handleConfirmDelete = async () => {
    if (!playerToDelete) return;

    const { id, name } = playerToDelete;

    setError('');
    setIsDeleting(id);
    setIsConfirmOpen(false);

    try {
      // 🔑 삭제 API 호출
      await api.deletePlayer(teamId, id);
      toast.success(`${name} 선수가 성공적으로 삭제되었습니다.`);

      fetchPlayers();
    } catch (err) {
      const errorMessage = err.response?.data?.message || '선수 삭제에 실패했습니다. (권한 확인)';
      toast.error(errorMessage);
    } finally {
      setIsDeleting(null);
    }
  };

  // 수정 버튼 클릭 시
  const handleEditClick = (player) => {
    setEditingPlayer(player); // 수정 모드 + 선수 정보 전달
    setFormError('');
    setIsFormModalOpen(true);
  };

  // 등록 버튼 클릭 시
  const handleCreateClick = () => {
    setEditingPlayer(null); // 등록 모드
    setFormError('');
    setIsFormModalOpen(true);
  };

  // 폼 닫기 공통 함수 (등록/수정 취소 시 호출)
  const handleFormCancel = () => {
    setIsFormModalOpen(false);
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

  // 헤더에 제목과 '추가' 버튼을 표시합니다. 선수가 없으면 본문에 추가 버튼이 있으므로 헤더에서는 숨깁니다.
  useEffect(() => {
    setTitle('선수 관리');
    setActions(
      isEmpty ? null : (
        <button type="button" onClick={handleCreateClick} className="h-11 px-3 text-body font-semibold text-accent-text">
          추가
        </button>
      )
    );
    return () => {
      setTitle(null);
      setActions(null);
    };
  }, [setTitle, setActions, isEmpty]);

  const isFirstLoading = loading && players.length === 0;

  const keyword = search.trim().toLowerCase();
  const groups = PLAYER_GROUPS.map((group) => ({ ...group, players: players.filter((p) => getGroupKey(p) === group.key) }));
  const visibleGroups = groups
    .filter(({ key }) => filter === 'ALL' || filter === key)
    .map((group) => ({
      ...group,
      players: group.players
        .filter(({ name, backNumber }) => name.toLowerCase().includes(keyword) || String(backNumber) === keyword)
        .sort((a, b) => a.backNumber - b.backNumber),
    }))
    .filter((group) => group.players.length > 0);

  return (
    <div className="pb-6">
      <LoadingOverlay
        isActive={isSubmitting}
        mainText={editingPlayer?.playerId ? '선수 정보 수정 중...' : '새 선수 등록 중...'}
        subText="잠시만 기다려주세요."
      />
      <LoadingOverlay
        isActive={!!isDeleting}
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
          {[{ key: 'ALL', label: '전체', players }, ...groups.filter((g) => g.key !== 'ETC' || g.players.length > 0)].map(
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
                  {key === 'ALL' || key === 'ETC' ? label : key} {groupPlayers.length}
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
            {groupPlayers.map((player) => (
              <div key={player.playerId} className="py-1.5 flex items-center gap-3">
                <Shirt number={player.backNumber} isGoalkeeper={key === 'GK'} className="w-9 h-9" />
                <div className="grow min-w-0">
                  <p className="text-body font-semibold text-ink truncate">{player.name}</p>
                  <p className="text-label text-ink-3">등번호 {player.backNumber}</p>
                </div>
                <div className="flex shrink-0 -mr-3">
                  <button
                    onClick={() => handleEditClick(player)}
                    className="w-11 h-11 grid place-items-center rounded-full text-ink-3 hover:text-ink transition duration-150"
                    aria-label={`${player.name} 수정`}
                  >
                    <Edit className="w-4.5 h-4.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteClick(player.playerId, player.name)}
                    className="w-11 h-11 grid place-items-center rounded-full text-ink-3 hover:text-danger transition duration-150"
                    aria-label={`${player.name} 삭제`}
                    disabled={!!isDeleting}
                  >
                    <CircleX className="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>
            ))}
          </section>
        ))
      )}
      {/* 열 때마다 새로 마운트하여 이전 입력값이 남지 않도록 합니다. */}
      {isFormModalOpen && (
        <PlayerFormModal
          isOpen={isFormModalOpen}
          onClose={handleFormCancel}
          onSubmit={handleFormSubmit}
          initialData={editingPlayer}
          isSubmitting={isSubmitting}
          error={formError}
        />
      )}

      {/* 삭제 확인 다이얼로그 렌더링 */}
      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title="선수 삭제"
        message={`정말로 '${playerToDelete?.name}' 선수를 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`}
        confirmText="삭제"
      />
    </div>
  );
};

export default PlayerListPage;
