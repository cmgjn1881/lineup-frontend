// src/pages/FormationPage.jsx

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import FootballPitch from '../components/FootballPitch';
import PlayerIcon from '../components/PlayerIcon';
import ConfirmDialog from '../components/common/ConfirmDialog';
import PlayerListPanel from '../components/PlayerListPanel';
import { RotateCcw, List, Share } from 'lucide-react';
import Button from '../components/common/Button';
import { useApiClient } from '../api/ApiClient';
import PlayerListModal from '../components/PlayerListModal';
import { useFormationDrag } from '../hooks/useFormationDrag';
import { useHeaderActions } from '../context/HeaderActionsContext.jsx';
import FormationNameModal from '../components/FormationNameModal';
import FormationLoadModal from '../components/FormationLoadModal';
import PlayerDetailModal from '../components/PlayerDetailModal';
import ShareFormationModal from '../components/ShareFormationModal.jsx';
import QuarterStatusSheet from '../components/QuarterStatusSheet';
import UnassignedPlayers from '../components/UnassignedPlayers';
import { formatMatch } from '../utils/matchInfo';
import { compareByPosition } from '../utils/positions';
import { usePageNavigation } from '../hooks/usePageNavigation.js';
import { useFormationManager } from '../hooks/useFormationManager.js';
import { useFormationShare } from '../hooks/useFormationShare.js';
import toast from 'react-hot-toast';
import LoadingOverlay from '../components/common/LoadingOverlay.jsx';

const TOOL_BUTTON =
  'w-13 min-h-11 flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold text-ink-2 hover:text-ink transition duration-150 active:scale-98';

// 경기장 전체가 스크롤 없이 보이도록 남는 높이에 너비를 맞춥니다. (6.25rem은 경기장 위쪽 영역의 높이)
// 선수 아이콘이 겹치지 않게 280px보다 작아지지는 않으며, 그보다 낮은 화면에서는 스크롤됩니다.
const PITCH_FIT = 'w-[min(100%,max(280px,(100cqh-6.25rem)*2/3))]';

const FormationPage = ({ team, teamId }) => {
  const { setActions, setTitle } = useHeaderActions();
  const api = useApiClient();
  const { formationId: routeFormationId } = useParams();
  const navigate = useNavigate();
  const { state: locationState } = useLocation();

  const [referees, setReferees] = useState({ 1: '', 2: '', 3: '', 4: '' });

  const {
    formationsByQuarter,
    activeQuarter,
    setActiveQuarter,
    loadFormation,
    draggingId,
    setPitchRef,
    handleMouseDown,
    activeSlot,
    handleSlotClick,
    isDragClick,
    handleAssignPlayer,
    resetFormation,
    isDirty,
    pitchRef,
    markAsSaved,
    markAsUnsaved,
  } = useFormationDrag(referees);

  const [teamPlayers, setTeamPlayers] = useState([]);
  const [playersLoading, setPlayersLoading] = useState(true);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [pickedPlayer, setPickedPlayer] = useState(null); // 목록에서 골라 배정할 자리를 기다리는 선수
  const [isPlayerDetailModalOpen, setIsPlayerDetailModalOpen] = useState(false);
  const [selectedPlayerSlot, setSelectedPlayerSlot] = useState(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  // 이미 화면에 반영한 주소의 포메이션 ID. 주소가 이 값과 다를 때만 새로 불러옵니다.
  const openedFormationIdRef = useRef(null);

  // 저장이나 불러오기가 끝나기 전에 화면을 떠났다면 주소를 바꾸지 않습니다.
  const isMountedRef = useRef(false);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // 저장하거나 불러온 포메이션에 맞춰 주소를 바꿔, 새로고침해도 같은 포메이션이 열리게 합니다.
  const handleFormationChange = useCallback(
    (formationId) => {
      const id = formationId === null ? null : String(formationId);
      if (!isMountedRef.current || openedFormationIdRef.current === id) return;
      openedFormationIdRef.current = id;
      navigate(`/teams/${teamId}/formation${id ? `/${id}` : ''}`, { replace: true, state: locationState });
    },
    [navigate, teamId, locationState]
  );

  // 포메이션 초기화 시 실행될 콜백
  const onResetConfirm = () => {
    resetFormation();
    resetFormationName(); // 훅에서 가져온 함수 호출
    setReferees({ 1: '', 2: '', 3: '', 4: '' });
    setPickedPlayer(null);
  };

  // 커스텀 훅 호출
  const { confirmDialog, setConfirmDialog, handleReset } = usePageNavigation(isDirty, onResetConfirm);
  const {
    isSaveModalOpen,
    setIsSaveModalOpen,
    newFormationName,
    setNewFormationName,
    newMatch,
    setNewMatch,
    isLoadModalOpen,
    setIsLoadModalOpen,
    savedFormations,
    loadError,
    setLoadError,
    isLoadingFormation,
    isProcessing,
    currentFormationName,
    currentMatch,
    handleLoad,
    handleSave,
    handleConfirmSave,
    handleDeleteFormation,
    handleSelectFormation,
    openFormation,
    resetFormationName,
  } = useFormationManager({
    api,
    teamId,
    isDirty,
    formationsByQuarter,
    loadFormation,
    markAsSaved,
    markAsUnsaved,
    setConfirmDialog,
    teamPlayers,
    referees,
    setReferees,
    onFormationChange: handleFormationChange,
  });

  const teamName = team.name;
  const matchSummary = formatMatch(currentMatch);
  const { isSharing, capturingQuarter, shareQuarters } = useFormationShare({
    teamName,
    pitchElement: pitchRef,
    setActiveQuarter,
  });

  // 컴포넌트 마운트 시 팀 선수 목록을 불러옵니다.
  useEffect(() => {
    const fetchTeamPlayers = async () => {
      if (!teamId) return;
      setPlayersLoading(true);
      try {
        const res = await api.getTeamPlayers(teamId);
        const playersWithId = res.data.map((p) => ({ ...p, id: p.playerId }));
        setTeamPlayers(playersWithId);
      } catch (err) {
        console.error(err.response?.data?.message || '선수 목록을 불러오는 데 실패했습니다.');
      } finally {
        setPlayersLoading(false);
      }
    };
    fetchTeamPlayers();
  }, [api, teamId]);

  // 주소에 포메이션 ID가 있으면(팀 화면의 썸네일, 새로고침 등) 그 포메이션을 엽니다.
  useEffect(() => {
    if (!routeFormationId || playersLoading || openedFormationIdRef.current === routeFormationId) return;

    openedFormationIdRef.current = routeFormationId;
    openFormation(routeFormationId).then((name) => {
      // 삭제됐거나 권한이 없는 포메이션이면 팀 화면으로 돌려보냅니다.
      if (!name && isMountedRef.current) navigate(`/teams/${teamId}`, { replace: true, state: locationState });
    });
  }, [routeFormationId, playersLoading, openFormation, navigate, teamId, locationState]);

  // 헤더에 포메이션 이름과 팀 이름을 표시합니다.
  useEffect(() => {
    setTitle(
      <>
        <span className="block truncate">{currentFormationName || '새 라인업'}</span>
        <small className="block text-caption font-medium text-ink-3 truncate">{teamName}</small>
      </>
    );
    return () => setTitle(null);
  }, [setTitle, currentFormationName, teamName]);

  // 헤더에 '리스트 목록' 버튼을 추가하기 위한 useEffect
  useEffect(() => {
    setActions(
      <button
        onClick={handleLoad}
        className="w-11 h-11 grid place-items-center text-ink rounded-full transition duration-150"
        aria-label="포메이션 불러오기"
      >
        <List className="w-5 h-5" />
      </button>
    );

    // 페이지를 벗어날 때(unmount) 헤더 버튼을 정리합니다.
    return () => {
      setActions(null);
    };
  }, [setActions, handleLoad]);

  const handleCloseLoadModal = () => {
    setIsLoadModalOpen(false);
    setLoadError(null);
  };

  const handleClosePlayerDetailModal = () => {
    setIsPlayerDetailModalOpen(false);
    setSelectedPlayerSlot(null);
  };

  const handleCloseSaveModal = () => {
    setIsSaveModalOpen(false);
    setNewFormationName('');
  };

  // 할당된 선수 슬롯에서 선수 정보를 제거합니다.
  const handleRemovePlayerFromSlot = () => {
    if (!selectedPlayerSlot) return;
    // 1. 선수가 없는 '빈 슬롯' 데이터 객체 생성
    // dbPlayerId, name, backNumber 등을 null/undefined로 만듭니다.
    const emptyPlayer = {
      id: null,
      dbPlayerId: null,
      name: null,
      backNumber: null,
      // 나머지 필드는 훅이 알아서 처리하거나 빈 값으로 설정
    };

    handleAssignPlayer(selectedPlayerSlot.id, emptyPlayer);

    toast.success(`선수 ${selectedPlayerSlot.name}을(를) 슬롯에서 제거했습니다.`);

    // 3. 모달 닫기 및 상태 초기화
    setSelectedPlayerSlot(null);
    setIsPlayerDetailModalOpen(false);
  };

  // 선수 목록 모달을 다시 띄워 수정을 허용합니다.
  const handleModifyPlayer = () => {
    if (!selectedPlayerSlot) return;

    // 1. 상세 모달 닫기
    setIsPlayerDetailModalOpen(false);

    // 2. 선수 목록 모달 열기
    handleSlotClick(selectedPlayerSlot.id, selectedPlayerSlot.posKey);
  };

  // 선수별로 출전하는 쿼터 목록
  const quartersByPlayer = useMemo(() => {
    const result = {};
    Object.entries(formationsByQuarter).forEach(([quarter, formation]) => {
      formation.forEach(({ dbPlayerId }) => {
        if (dbPlayerId) (result[dbPlayerId] ??= []).push(Number(quarter));
      });
    });
    return result;
  }, [formationsByQuarter]);

  // 현재 쿼터에 배정되지 않은 선수
  const unassignedPlayers = teamPlayers
    .filter((player) => !quartersByPlayer[player.id]?.includes(activeQuarter))
    .sort(compareByPosition);

  const handleSelectQuarter = (quarter) => {
    setPickedPlayer(null);
    setActiveQuarter(quarter);
  };

  const handleSlotPress = (player) => {
    // 드래그로 위치를 옮긴 직후에는 아무것도 하지 않습니다.
    if (isDragClick()) return;

    if (pickedPlayer) {
      handleAssignPlayer(player.id, pickedPlayer);
      setPickedPlayer(null);
    } else if (player.dbPlayerId) {
      setSelectedPlayerSlot(player);
      setIsPlayerDetailModalOpen(true);
    } else {
      handleSlotClick(player.id, player.posKey);
    }
  };

  const handleShare = (quarters) => {
    setIsShareModalOpen(false);
    setPickedPlayer(null);
    shareQuarters(quarters);
  };

  return (
    <div className="h-full flex flex-col">
      <LoadingOverlay
        isActive={isLoadingFormation}
        mainText="포메이션 불러오는 중..."
        subText="선택하신 포메이션을 적용하고 있습니다."
      />
      <LoadingOverlay isActive={isProcessing} mainText="포메이션 저장 중..." subText="잠시만 기다려주세요." />
      <LoadingOverlay isActive={isSharing} mainText="포메이션 이미지 생성 중..." subText="잠시만 기다려주세요." />

      {/* 1. 경기 정보, 쿼터, 경기장: 화면이 작으면 이 영역만 스크롤됩니다. */}
      <div className="grow min-h-0 [container-type:size] overflow-y-auto overscroll-y-contain px-4.5 pb-1">
        <div className="h-7 flex items-center gap-2 text-xs text-ink-2">
          <p className="grow min-w-0 truncate">{matchSummary}</p>
          <label className="shrink-0 flex items-center gap-1">
            심판
            <input
              type="text"
              value={referees[activeQuarter] || ''}
              onChange={(e) => setReferees((prev) => ({ ...prev, [activeQuarter]: e.target.value }))}
              placeholder="이름 입력"
              maxLength="4"
              className="w-13 py-1 bg-transparent font-semibold text-ink placeholder:font-normal placeholder:text-ink-3 border-b border-dashed border-surface-3 focus:outline-none focus:border-accent-text transition-colors"
            />
          </label>
        </div>

        <div className="mt-1.5 mb-2.5 p-0.75 grid grid-cols-4 rounded-control bg-surface-1">
          {[1, 2, 3, 4].map((quarter) => {
            const isActive = activeQuarter === quarter;
            const count = formationsByQuarter[quarter]?.filter((player) => player.dbPlayerId).length ?? 0;
            return (
              <button
                key={quarter}
                type="button"
                onClick={() => handleSelectQuarter(quarter)}
                aria-pressed={isActive}
                className={`h-11 rounded-[9px] flex flex-col items-center justify-center transition-colors duration-150 ${
                  isActive ? 'bg-surface-3' : ''
                }`}
              >
                <span className={`text-body leading-tight font-bold ${isActive ? 'text-ink' : 'text-ink-2'}`}>
                  {quarter}Q
                </span>
                <span className={`text-[10px] leading-tight font-semibold ${isActive ? 'text-accent-text' : 'text-ink-3'}`}>
                  {count}명
                </span>
              </button>
            );
          })}
        </div>

        {/* 공유 이미지의 크기는 화면 높이와 상관없이 같도록 원래 너비로 만듭니다. */}
        <FootballPitch ref={setPitchRef} className={capturingQuarter ? 'w-full' : PITCH_FIT}>
          {/* 쿼터와 심판 이름은 공유 이미지로 만드는 동안에만 경기장 위에 표시합니다. */}
          {capturingQuarter && (
            <>
              <div className="absolute top-2 left-2 z-20 p-2 rounded-small bg-black/60 text-white text-xs font-bold">
                {capturingQuarter}Q
              </div>
              {referees[activeQuarter]?.trim() && (
                <div className="absolute top-2 right-2 z-20 p-2 rounded-small bg-black/60 text-white text-xs font-bold">
                  심판 {referees[activeQuarter]}
                </div>
              )}
            </>
          )}
          {formationsByQuarter[activeQuarter]?.map((player) => (
            <div
              key={player.id}
              // 이미지로 만드는 중에는 이동 효과가 끝나기 전에 찍히지 않도록 바로 옮깁니다.
              className={`absolute ${
                player.id === draggingId || capturingQuarter
                  ? ''
                  : 'transition-[left,top] duration-500 ease-spring motion-reduce:transition-none'
              }`}
              onMouseDown={(e) => handleMouseDown(e, player.id)}
              onTouchStart={(e) => handleMouseDown(e, player.id)}
              onClick={() => handleSlotPress(player)}
              style={{
                top: `${player.y}%`,
                left: `${player.x}%`,
                transform: 'translate(-50%, -50%)',
                zIndex: player.id === draggingId ? 10 : 1, // 드래그 중인 선수를 위로 올립니다.
                touchAction: 'none', // ⚽️ 드래그 중 브라우저의 스크롤/새로고침 동작 방지
              }}
            >
              <PlayerIcon
                player={player}
                isDragging={player.id === draggingId}
                isTarget={!!pickedPlayer}
                quarters={capturingQuarter ? undefined : quartersByPlayer[player.dbPlayerId]}
              />
            </div>
          ))}
        </FootballPitch>
      </div>

      {/* 2. 배정되지 않은 선수와 버튼: 항상 화면 아래에 있습니다. */}
      <div className="shrink-0 bg-canvas pb-3">
        <p
          role="status"
          className={`px-4.5 pt-1.5 text-xs truncate ${pickedPlayer ? 'font-semibold text-accent-text' : 'text-ink-3'}`}
        >
          {pickedPlayer
            ? `${pickedPlayer.name} 선수를 넣을 자리를 눌러주세요`
            : '드래그로 위치 이동 · 아래 선수 → 자리 순서로 탭하면 배정'}
        </p>
        <UnassignedPlayers
          players={unassignedPlayers}
          loading={playersLoading}
          pickedId={pickedPlayer?.id}
          onPick={setPickedPlayer}
          quartersByPlayer={quartersByPlayer}
          onOpenStatus={() => setIsStatusOpen(true)}
        />
        <div className="mt-2.5 px-3.5 flex items-center gap-1">
          <button type="button" onClick={handleReset} className={TOOL_BUTTON} aria-label="포메이션 초기화">
            <RotateCcw className="w-5.5 h-5.5" strokeWidth={1.8} />
            초기화
          </button>
          <button
            type="button"
            onClick={() => setIsShareModalOpen(true)}
            className={TOOL_BUTTON}
            aria-label="포메이션 공유"
          >
            <Share className="w-5.5 h-5.5" strokeWidth={1.8} />
            공유
          </button>
          <Button onClick={handleSave} className="grow ml-1.5" aria-label="포메이션 저장하기">
            저장하기
          </Button>
        </div>
      </div>

      {isStatusOpen && (
        <QuarterStatusSheet
          players={teamPlayers}
          quartersByPlayer={quartersByPlayer}
          onClose={() => setIsStatusOpen(false)}
        />
      )}

      {/* 빈 자리를 눌렀을 때 */}
      {activeSlot && (
        <PlayerListModal
          isOpen={!!activeSlot}
          onClose={() => handleSlotClick(null)}
          title={`'${activeSlot.posKey}' 포지션 선수 배정`}
        >
          <PlayerListPanel
            allPlayers={unassignedPlayers}
            loading={playersLoading}
            onPlayerClick={(player) => handleAssignPlayer(activeSlot.id, player)}
          />
        </PlayerListModal>
      )}

      <FormationLoadModal
        isOpen={isLoadModalOpen}
        onClose={handleCloseLoadModal}
        savedFormations={savedFormations}
        onLoad={handleSelectFormation}
        onDelete={handleDeleteFormation}
        loadError={loadError}
      />

      <FormationNameModal
        isOpen={isSaveModalOpen}
        onClose={handleCloseSaveModal}
        onConfirm={handleConfirmSave}
        value={newFormationName}
        onChange={(e) => setNewFormationName(e.target.value)}
        match={newMatch}
        onMatchChange={setNewMatch}
      />

      {/* 배정된 선수를 눌렀을 때 */}
      <PlayerDetailModal
        isOpen={isPlayerDetailModalOpen}
        onClose={handleClosePlayerDetailModal}
        selectedSlot={selectedPlayerSlot}
        onRemove={handleRemovePlayerFromSlot}
        onModify={handleModifyPlayer}
      />

      {/* 열 때마다 새로 마운트하여 이전 쿼터 선택이 남지 않도록 합니다. */}
      {isShareModalOpen && (
        <ShareFormationModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          onSubmit={handleShare}
          formationsByQuarter={formationsByQuarter}
        />
      )}

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={() => {
          confirmDialog.onConfirm();
          setConfirmDialog({ ...confirmDialog, isOpen: false });
        }}
        onClose={() => {
          confirmDialog.onClose?.();
          setConfirmDialog({ ...confirmDialog, isOpen: false });
        }}
        confirmText={confirmDialog.confirmText}
        cancelText={confirmDialog.cancelText}
      />
    </div>
  );
};

export default FormationPage;
