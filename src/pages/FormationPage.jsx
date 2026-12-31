// src/pages/FormationPage.jsx

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import DropZone from '../components/DropZone';
import FootballPitch from '../components/FootballPitch';
import PitchSlot from '../components/PitchSlot';
import { ShimmerLine } from '../components/common/Shimmer';
import ConfirmDialog from '../components/common/ConfirmDialog';
import LeaveDialog from '../components/LeaveDialog';
import FormationActions from '../components/FormationActions';
import QuarterTabs from '../components/QuarterTabs';
import { useApiClient } from '../api/ApiClient';
import { useFormationDrag } from '../hooks/useFormationDrag';
import { useHeaderActions } from '../context/HeaderActionsContext.jsx';
import SaveFormationSheet from '../components/SaveFormationSheet';
import ShareScreen from '../components/ShareScreen';
import ShapeSheet from '../components/ShapeSheet';
import QuarterStatusSheet from '../components/QuarterStatusSheet';
import SlotSheet from '../components/SlotSheet';
import UnassignedPlayers from '../components/UnassignedPlayers';
import { KEEPER_GAP, LOW_SCREEN, PITCH_INSET, PITCH_SIZE } from '../utils/formationLayout';
import { formatMatch } from '../utils/matchInfo';
import { toPlayer } from '../utils/players';
import { compareByPosition, putMatchingFirst } from '../utils/positions';
import { EMPTY_REFEREES, QUARTERS } from '../utils/quarters';
import { findShape } from '../utils/shapes';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { usePageNavigation } from '../hooks/usePageNavigation.js';
import { useFormationManager } from '../hooks/useFormationManager.js';
import LoadingOverlay from '../components/common/LoadingOverlay.jsx';

const FormationPage = ({ team, teamId }) => {
  const { setTitle } = useHeaderActions();
  const api = useApiClient();
  const { formationId: routeFormationId } = useParams();
  const navigate = useNavigate();
  const { state: locationState } = useLocation();

  const [referees, setReferees] = useState(EMPTY_REFEREES);

  const {
    formationsByQuarter,
    activeQuarter,
    setActiveQuarter,
    loadFormation,
    draggingId,
    swapTargetId,
    dropPosKey,
    setPitchRef,
    handleMouseDown,
    changeShape,
    changedShapeName,
    undoShapeChange,
    isDragClick,
    handleAssignPlayer,
    resetFormation,
    isDirty,
    markAsSaved,
  } = useFormationDrag(referees);

  const [teamPlayers, setTeamPlayers] = useState([]);
  const [playersLoading, setPlayersLoading] = useState(true);
  const [isPlayersFailed, setIsPlayersFailed] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [pickedPlayer, setPickedPlayer] = useState(null); // 목록에서 골라 배정할 자리를 기다리는 선수
  const isLowScreen = useMediaQuery(LOW_SCREEN);
  const [selectedSlotId, setSelectedSlotId] = useState(null); // 넣거나 바꿀 선수를 고르는 중인 자리
  const [isShapeOpen, setIsShapeOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  // 저장된 포메이션을 열었는지. 그전에는 누를 수 없고, 빈 자리만 보여줍니다. (FormationSkeleton과 같은 모양)
  const [isOpened, setIsOpened] = useState(!routeFormationId);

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
    setReferees(EMPTY_REFEREES);
    setPickedPlayer(null);
    setSelectedSlotId(null);
  };

  // 커스텀 훅 호출
  const { confirmDialog, setConfirmDialog, handleReset, isLeaveBlocked, leave, stay } = usePageNavigation(
    isDirty,
    onResetConfirm
  );
  const {
    isSaveModalOpen,
    setIsSaveModalOpen,
    newFormationName,
    setNewFormationName,
    newMatch,
    setNewMatch,
    isLoadingFormation,
    isProcessing,
    currentFormationName,
    currentMatch,
    handleSave,
    handleConfirmSave,
    openFormation,
    resetFormationName,
  } = useFormationManager({
    api,
    teamId,
    formationsByQuarter,
    loadFormation,
    markAsSaved,
    teamPlayers,
    referees,
    setReferees,
    onFormationChange: handleFormationChange,
  });

  const teamName = team.name;
  const matchSummary = formatMatch(currentMatch);

  // 컴포넌트 마운트 시 팀 선수 목록을 불러옵니다.
  const fetchTeamPlayers = useCallback(async () => {
    if (!teamId) return;
    setPlayersLoading(true);
    try {
      const res = await api.getTeamPlayers(teamId);
      setTeamPlayers(res.data.map(toPlayer));
      setIsPlayersFailed(false);
    } catch (err) {
      console.error(err.response?.data?.message || '선수 목록을 불러오는 데 실패했습니다.');
      setIsPlayersFailed(true);
    } finally {
      setPlayersLoading(false);
    }
  }, [api, teamId]);

  useEffect(() => {
    fetchTeamPlayers();
  }, [fetchTeamPlayers]);

  const handleRetryPlayers = isPlayersFailed ? fetchTeamPlayers : undefined;

  // 주소에 포메이션 ID가 있으면(팀 화면의 썸네일, 새로고침 등) 그 포메이션을 엽니다.
  useEffect(() => {
    if (!routeFormationId || playersLoading || openedFormationIdRef.current === routeFormationId) return;

    openedFormationIdRef.current = routeFormationId;
    openFormation(routeFormationId).then((name) => {
      // 삭제됐거나 권한이 없는 포메이션이면 팀 화면으로 돌려보냅니다.
      if (name) setIsOpened(true);
      else if (isMountedRef.current) navigate(`/teams/${teamId}`, { replace: true, state: locationState });
    });
  }, [routeFormationId, playersLoading, openFormation, navigate, teamId, locationState]);

  const isOpening = !isOpened || isLoadingFormation;

  // 헤더에 '우리 팀 vs 상대 팀'(상대 팀이 없으면 우리 팀)과 포메이션 이름을 표시합니다.
  const headerTitle = currentMatch.opponent ? `${teamName} vs ${currentMatch.opponent}` : teamName;
  useEffect(() => {
    setTitle(
      <>
        <span className="block truncate">{headerTitle}</span>
        <small className="block text-caption font-medium text-ink-3 truncate">
          {isOpening ? '\u00a0' : currentFormationName || '새 라인업'}
        </small>
      </>
    );
    return () => setTitle(null);
  }, [setTitle, headerTitle, currentFormationName, isOpening]);

  // 나가려다 '저장하기'를 고르면, 저장을 마친 뒤 이전 화면으로 돌아갑니다.
  const leaveAfterSaveRef = useRef(false);
  const [isLeavingAfterSave, setIsLeavingAfterSave] = useState(false);

  useEffect(() => {
    // 저장이 반영되기 전에 이동하면 다시 막히므로 isDirty가 풀린 뒤에 이동합니다.
    if (!isLeavingAfterSave || isDirty) return;
    // 새 탭에서 바로 연 화면은 돌아갈 기록이 없으므로 팀 화면으로 갑니다.
    navigate(...(window.history.state?.idx > 0 ? [-1] : [`/teams/${teamId}`]));
  }, [isLeavingAfterSave, isDirty, navigate, teamId]);

  const handleSaveAndLeave = () => {
    stay();
    leaveAfterSaveRef.current = handleSave();
  };

  const handleSaveModalConfirm = async () => {
    const isSaved = await handleConfirmSave();
    if (isSaved && leaveAfterSaveRef.current) setIsLeavingAfterSave(true);
  };

  const handleSaveClick = () => {
    leaveAfterSaveRef.current = false;
    handleSave();
  };

  const handleCloseSaveModal = () => {
    setIsSaveModalOpen(false);
    setNewFormationName('');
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

  const selectedSlot = formationsByQuarter[activeQuarter]?.find((slot) => slot.id === selectedSlotId);

  // 현재 쿼터에 배정되지 않은 선수. 자리를 골랐으면 그 자리에 맞는 선수가 먼저 옵니다.
  const sortedUnassigned = teamPlayers
    .filter((player) => !quartersByPlayer[player.id]?.includes(activeQuarter))
    .sort(compareByPosition);
  const unassignedPlayers = selectedSlot ? putMatchingFirst(sortedUnassigned, selectedSlot.posKey) : sortedUnassigned;

  const assignedCounts = Object.fromEntries(
    QUARTERS.map((quarter) => [
      quarter,
      formationsByQuarter[quarter]?.filter((player) => player.dbPlayerId).length ?? 0,
    ])
  );

  const handleSelectQuarter = (quarter) => {
    setPickedPlayer(null);
    setSelectedSlotId(null);
    setActiveQuarter(quarter);
  };

  const currentShape = findShape(formationsByQuarter[activeQuarter]);

  const handleOpenShape = () => {
    setPickedPlayer(null);
    setSelectedSlotId(null);
    setIsShapeOpen(true);
  };

  const handleSelectShape = (shape) => {
    changeShape(shape);
    setIsShapeOpen(false);
  };

  // 빈 자리를 채웠으면 다음 빈 자리로 넘어가고, 더 채울 것이 없거나 교체였으면 선택을 풉니다.
  const handleSelectForSlot = (player) => {
    handleAssignPlayer(selectedSlot.id, player);

    const slots = formationsByQuarter[activeQuarter];
    const index = slots.indexOf(selectedSlot);
    const nextSlot = [...slots.slice(index + 1), ...slots.slice(0, index)].find((slot) => !slot.dbPlayerId);
    const canContinue = !selectedSlot.dbPlayerId && unassignedPlayers.length > 1;
    setSelectedSlotId(canContinue && nextSlot ? nextSlot.id : null);
  };

  const handleRemoveFromSlot = () => {
    handleAssignPlayer(selectedSlot.id, {});
    setSelectedSlotId(null);
  };

  // 선수가 없는 잔디를 누르면 선택을 풉니다.
  const handlePitchClick = (e) => {
    if (isDragClick() || e.target.closest('[data-player-icon]')) return;
    setPickedPlayer(null);
    setSelectedSlotId(null);
  };

  const getHint = () => {
    if (isOpening) return '\u00a0'; // 안내는 LoadingOverlay에 나옵니다.
    if (pickedPlayer) return `${pickedPlayer.name} 선수를 넣을 자리를 눌러주세요`;
    if (selectedSlot && !isLowScreen) {
      const { dbPlayerId, name, posKey } = selectedSlot;
      if (unassignedPlayers.length === 0) return dbPlayerId ? `${name} 선수를 선택했어요` : `${posKey} 자리를 선택했어요`;
      return dbPlayerId ? `${name} 선수와 바꿀 선수를 아래에서 눌러주세요` : `${posKey} 자리에 넣을 선수를 아래에서 눌러주세요`;
    }
    if (changedShapeName) return `${changedShapeName} 대형으로 바꿨어요`;
    return `드래그로 위치 이동 · ${isLowScreen ? '자리를 탭하면 선수 배정' : '자리와 아래 선수를 차례로 탭하면 배정'}`;
  };
  const isHintActive = pickedPlayer || (selectedSlot && !isLowScreen);

  const handleSlotPress = (player) => {
    // 드래그로 위치를 옮긴 직후에는 아무것도 하지 않습니다.
    if (isDragClick()) return;

    if (pickedPlayer) {
      handleAssignPlayer(player.id, pickedPlayer);
      setPickedPlayer(null);
    } else {
      setSelectedSlotId(player.id === selectedSlotId ? null : player.id); // 다시 누르면 선택을 풉니다.
    }
  };

  return (
    <div className="h-full flex flex-col">
      <LoadingOverlay isActive={isOpening} mainText="라인업을 불러오는 중이에요" subText="잠시만 기다려주세요." />
      <LoadingOverlay isActive={isProcessing} mainText="포메이션 저장 중..." subText="잠시만 기다려주세요." />

      {/* 1. 경기 정보, 쿼터, 경기장: 화면이 작으면 이 영역만 스크롤됩니다. */}
      <div inert={isOpening} className="grow min-h-0 [container-type:size] overflow-y-auto overscroll-y-contain px-4.5 pb-1">
        {isOpening ? (
          <ShimmerLine className="h-7" barClassName="w-[45%] h-2.5" />
        ) : (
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
        )}

        <QuarterTabs
          activeQuarter={activeQuarter}
          counts={isOpening ? undefined : assignedCounts}
          onSelect={handleSelectQuarter}
        />

        <FootballPitch ref={setPitchRef} className={`${PITCH_SIZE} ${PITCH_INSET} ${KEEPER_GAP}`} onClick={handlePitchClick}>
          {dropPosKey && <DropZone posKey={dropPosKey} />}
          {formationsByQuarter[activeQuarter]?.map((player) => (
            <PitchSlot
              key={player.id}
              // 끄는 동안에는 놓으면 바뀔 포지션을 보여줍니다.
              player={player.id === draggingId && dropPosKey ? { ...player, posKey: dropPosKey } : player}
              formation={formationsByQuarter[activeQuarter]}
              isDimmed={selectedSlot && !isLowScreen && player.id !== selectedSlotId}
              isDragging={player.id === draggingId}
              isSwapping={swapTargetId !== null && (player.id === draggingId || player.id === swapTargetId)}
              isTarget={!!pickedPlayer}
              isSelected={player.id === selectedSlotId}
              quarters={quartersByPlayer[player.dbPlayerId]}
              onMouseDown={(e) => handleMouseDown(e, player.id)}
              onTouchStart={(e) => handleMouseDown(e, player.id)}
              onClick={() => handleSlotPress(player)}
            />
          ))}
        </FootballPitch>
      </div>

      {/* 2. 배정되지 않은 선수(낮은 화면에서는 시트로 표시)와 버튼: 항상 화면 아래에 있습니다. */}
      <div className="shrink-0 bg-canvas pb-3">
        <div className="px-4.5 pt-1.5 flex items-center gap-2 text-xs">
          <p
            role="status"
            className={`min-w-0 truncate ${isHintActive ? 'font-semibold text-accent-text' : 'text-ink-3'}`}
          >
            {getHint()}
          </p>
          {changedShapeName && !isHintActive && (
            <button type="button" onClick={undoShapeChange} className="shrink-0 -my-3 h-10 px-1 font-semibold text-accent-text">
              되돌리기
            </button>
          )}
          {!isOpening && (
            <button
              type="button"
              onClick={handleOpenShape}
              aria-label={`대형 바꾸기${currentShape ? `, 현재 ${currentShape.name}` : ''}`}
              className="shrink-0 ml-auto -my-3 h-10 flex items-center"
            >
              <span className="h-6 pl-2.5 pr-1.5 rounded-full bg-surface-2 font-semibold text-ink flex items-center gap-0.5">
                {currentShape?.name ?? '대형 선택'}
                <ChevronDown size={14} />
              </span>
            </button>
          )}
        </div>
        <div inert={isOpening}>
          {!isLowScreen && (
            <UnassignedPlayers
              players={unassignedPlayers}
              loading={playersLoading || isOpening}
              onRetry={handleRetryPlayers}
              pickedId={pickedPlayer?.id}
              onPick={selectedSlot ? handleSelectForSlot : setPickedPlayer}
              selectedSlot={selectedSlot}
              onRemove={handleRemoveFromSlot}
              quartersByPlayer={quartersByPlayer}
              onOpenStatus={() => setIsStatusOpen(true)}
            />
          )}
          <FormationActions
            isLowScreen={isLowScreen}
            onReset={handleReset}
            onOpenStatus={() => setIsStatusOpen(true)}
            onShare={() => setIsShareOpen(true)}
            onSave={handleSaveClick}
          />
        </div>
      </div>

      {isLowScreen && selectedSlot && (
        <SlotSheet
          key={selectedSlot.id}
          slot={selectedSlot}
          players={unassignedPlayers}
          loading={playersLoading}
          onRetry={handleRetryPlayers}
          quartersByPlayer={quartersByPlayer}
          onSelect={handleSelectForSlot}
          onRemove={handleRemoveFromSlot}
          onClose={() => setSelectedSlotId(null)}
        />
      )}

      {isShapeOpen && (
        <ShapeSheet
          quarter={activeQuarter}
          currentShape={currentShape}
          onSelect={handleSelectShape}
          onClose={() => setIsShapeOpen(false)}
        />
      )}

      {isStatusOpen && (
        <QuarterStatusSheet
          players={teamPlayers}
          onRetry={handleRetryPlayers}
          quartersByPlayer={quartersByPlayer}
          onClose={() => setIsStatusOpen(false)}
        />
      )}

      {isSaveModalOpen && (
        <SaveFormationSheet
          onClose={handleCloseSaveModal}
          onConfirm={handleSaveModalConfirm}
          name={newFormationName}
          onNameChange={setNewFormationName}
          match={newMatch}
          onMatchChange={setNewMatch}
        />
      )}

      {/* 열 때마다 새로 마운트하여 이전 쿼터 선택이 남지 않도록 합니다. */}
      {isShareOpen && (
        <ShareScreen
          team={team}
          match={currentMatch}
          formationsByQuarter={formationsByQuarter}
          referees={referees}
          onClose={() => setIsShareOpen(false)}
        />
      )}

      <LeaveDialog isOpen={isLeaveBlocked} onStay={stay} onLeave={leave} onSave={handleSaveAndLeave} />

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={() => {
          confirmDialog.onConfirm();
          setConfirmDialog({ ...confirmDialog, isOpen: false });
        }}
        onClose={() => {
          setConfirmDialog({ ...confirmDialog, isOpen: false });
        }}
        confirmText={confirmDialog.confirmText}
        cancelText={confirmDialog.cancelText}
      />
    </div>
  );
};

export default FormationPage;
