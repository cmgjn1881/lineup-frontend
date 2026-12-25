// src/pages/FormationPage.jsx

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import FootballPitch from '../components/FootballPitch';
import PlayerIcon from '../components/PlayerIcon';
import ConfirmDialog from '../components/common/ConfirmDialog';
import LeaveDialog from '../components/LeaveDialog';
import PlayerListPanel from '../components/PlayerListPanel';
import { ChartNoAxesColumn, RotateCcw, Share } from 'lucide-react';
import Button from '../components/common/Button';
import { useApiClient } from '../api/ApiClient';
import PlayerListModal from '../components/PlayerListModal';
import { useFormationDrag } from '../hooks/useFormationDrag';
import { useHeaderActions } from '../context/HeaderActionsContext.jsx';
import SaveFormationSheet from '../components/SaveFormationSheet';
import ShareScreen from '../components/ShareScreen';
import QuarterStatusSheet from '../components/QuarterStatusSheet';
import SlotSheet from '../components/SlotSheet';
import UnassignedPlayers from '../components/UnassignedPlayers';
import { formatMatch } from '../utils/matchInfo';
import { compareByPosition, putMatchingFirst } from '../utils/positions';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { usePageNavigation } from '../hooks/usePageNavigation.js';
import { useFormationManager } from '../hooks/useFormationManager.js';
import LoadingOverlay from '../components/common/LoadingOverlay.jsx';

const TOOL_BUTTON =
  'w-13 min-h-11 flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold text-ink-2 hover:text-ink transition duration-150 active:scale-98';

// 경기장을 남는 공간에 꽉 채웁니다. (6rem은 경기장 위쪽 영역의 높이) 세로로 긴 화면에서도 2:3보다 길어지지는 않습니다.
// 10rem은 키보드가 올라온 때처럼 아주 낮은 화면을 위한 최소 높이이며, 이때만 스크롤됩니다.
const PITCH_SIZE = 'h-[max(10rem,min(100cqh-6rem,150cqw))]';

// 맨 위나 아래에 있는 선수의 이름과 출전 막대가 경기장 밖으로 잘리지 않도록 남겨 두는 높이.
// 화면에 그리는 위치만 바꾸고, 저장하는 좌표는 그대로입니다.
const PITCH_INSET = '[--inset-top:2.5rem] [--inset-bottom:3.125rem] compact:[--inset-top:1.875rem] compact:[--inset-bottom:2.375rem]';

// 이보다 낮은 화면(아이폰 SE 등)에서는 선수 목록까지 놓으면 경기장이 너무 작아져 자리 이름을 표시할 수 없습니다.
// 이때는 목록을 빼고, 자리를 누르면 바텀 시트에서 선수를 고르게 합니다.
const LOW_SCREEN = '(max-height: 757px)';

const FormationPage = ({ team, teamId }) => {
  const { setTitle } = useHeaderActions();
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
    markAsSaved,
  } = useFormationDrag(referees);

  const [teamPlayers, setTeamPlayers] = useState([]);
  const [playersLoading, setPlayersLoading] = useState(true);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [pickedPlayer, setPickedPlayer] = useState(null); // 목록에서 골라 배정할 자리를 기다리는 선수
  const isLowScreen = useMediaQuery(LOW_SCREEN);
  const [selectedSlotId, setSelectedSlotId] = useState(null); // 넣거나 바꿀 선수를 고르는 중인 자리
  const [isShareOpen, setIsShareOpen] = useState(false);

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

  // 헤더에 '우리 팀 vs 상대 팀'(상대 팀이 없으면 우리 팀)과 포메이션 이름을 표시합니다.
  const headerTitle = currentMatch.opponent ? `${teamName} vs ${currentMatch.opponent}` : teamName;
  useEffect(() => {
    setTitle(
      <>
        <span className="block truncate">{headerTitle}</span>
        <small className="block text-caption font-medium text-ink-3 truncate">{currentFormationName || '새 라인업'}</small>
      </>
    );
    return () => setTitle(null);
  }, [setTitle, headerTitle, currentFormationName]);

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

  const handleSelectQuarter = (quarter) => {
    setPickedPlayer(null);
    setSelectedSlotId(null);
    setActiveQuarter(quarter);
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
    if (pickedPlayer) return `${pickedPlayer.name} 선수를 넣을 자리를 눌러주세요`;
    if (selectedSlot && !isLowScreen) {
      return unassignedPlayers.length > 0
        ? `${selectedSlot.name} 선수와 바꿀 선수를 아래에서 눌러주세요`
        : `${selectedSlot.name} 선수를 선택했어요`;
    }
    return `드래그로 위치 이동 · ${isLowScreen ? '자리를 탭하면 선수 배정' : '아래 선수 → 자리 순서로 탭하면 배정'}`;
  };
  const isHintActive = pickedPlayer || (selectedSlot && !isLowScreen);

  const handleSlotPress = (player) => {
    // 드래그로 위치를 옮긴 직후에는 아무것도 하지 않습니다.
    if (isDragClick()) return;

    if (pickedPlayer) {
      handleAssignPlayer(player.id, pickedPlayer);
      setPickedPlayer(null);
    } else if (isLowScreen || player.dbPlayerId) {
      setSelectedSlotId(player.id === selectedSlotId ? null : player.id); // 다시 누르면 선택을 풉니다.
    } else {
      setSelectedSlotId(null);
      handleSlotClick(player.id, player.posKey);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <LoadingOverlay
        isActive={isLoadingFormation}
        mainText="포메이션 불러오는 중..."
        subText="선택하신 포메이션을 적용하고 있습니다."
      />
      <LoadingOverlay isActive={isProcessing} mainText="포메이션 저장 중..." subText="잠시만 기다려주세요." />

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

        <FootballPitch ref={setPitchRef} className={`${PITCH_SIZE} ${PITCH_INSET}`} onClick={handlePitchClick}>
          {formationsByQuarter[activeQuarter]?.map((player) => (
            <div
              key={player.id}
              className={`absolute ${selectedSlot && !isLowScreen && player.id !== selectedSlotId ? 'opacity-45' : ''} ${
                player.id === draggingId
                  ? ''
                  : 'transition-[left,top] duration-500 ease-spring motion-reduce:transition-none'
              }`}
              onMouseDown={(e) => handleMouseDown(e, player.id)}
              onTouchStart={(e) => handleMouseDown(e, player.id)}
              onClick={() => handleSlotPress(player)}
              style={{
                top: `clamp(var(--inset-top), ${player.y}%, 100% - var(--inset-bottom))`,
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
                isSelected={player.id === selectedSlotId}
                quarters={quartersByPlayer[player.dbPlayerId]}
              />
            </div>
          ))}
        </FootballPitch>
      </div>

      {/* 2. 배정되지 않은 선수(낮은 화면에서는 시트로 표시)와 버튼: 항상 화면 아래에 있습니다. */}
      <div className="shrink-0 bg-canvas pb-3">
        <p
          role="status"
          className={`px-4.5 pt-1.5 text-xs truncate ${isHintActive ? 'font-semibold text-accent-text' : 'text-ink-3'}`}
        >
          {getHint()}
        </p>
        {!isLowScreen && (
          <UnassignedPlayers
            players={unassignedPlayers}
            loading={playersLoading}
            pickedId={pickedPlayer?.id}
            onPick={selectedSlot ? handleSelectForSlot : setPickedPlayer}
            selectedSlot={selectedSlot}
            onRemove={handleRemoveFromSlot}
            quartersByPlayer={quartersByPlayer}
            onOpenStatus={() => setIsStatusOpen(true)}
          />
        )}
        <div className="mt-2.5 px-3.5 flex items-center gap-1">
          <button type="button" onClick={handleReset} className={TOOL_BUTTON} aria-label="포메이션 초기화">
            <RotateCcw className="w-5.5 h-5.5" strokeWidth={1.8} />
            초기화
          </button>
          {isLowScreen && (
            <button type="button" onClick={() => setIsStatusOpen(true)} className={TOOL_BUTTON}>
              <ChartNoAxesColumn className="w-5.5 h-5.5" strokeWidth={1.8} />
              출전 현황
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsShareOpen(true)}
            className={TOOL_BUTTON}
            aria-label="포메이션 공유"
          >
            <Share className="w-5.5 h-5.5" strokeWidth={1.8} />
            공유
          </button>
          <Button onClick={handleSaveClick} className="grow ml-1.5" aria-label="포메이션 저장하기">
            저장하기
          </Button>
        </div>
      </div>

      {isLowScreen && selectedSlot && (
        <SlotSheet
          key={selectedSlot.id}
          slot={selectedSlot}
          players={unassignedPlayers}
          loading={playersLoading}
          quartersByPlayer={quartersByPlayer}
          onSelect={handleSelectForSlot}
          onRemove={handleRemoveFromSlot}
          onClose={() => setSelectedSlotId(null)}
        />
      )}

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
