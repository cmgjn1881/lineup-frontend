// src/pages/FormationPage.jsx

import React, { useState, useEffect } from 'react';
import FootballPitch from '../components/FootballPitch';
import PlayerIcon from '../components/PlayerIcon';
import ConfirmDialog from '../components/common/ConfirmDialog';
import PlayerListPanel from '../components/PlayerListPanel';
import { RotateCcw, List, Download, Share2, PanelRightOpen, X } from 'lucide-react';
import Shirt from '../components/Shirt';
import { useApiClient } from '../api/ApiClient';
import PlayerListModal from '../components/PlayerListModal';
import { useFormationDrag } from '../hooks/useFormationDrag';
import { useHeaderActions } from '../context/HeaderActionsContext.jsx';
import FormationNameModal from '../components/FormationNameModal';
import FormationLoadModal from '../components/FormationLoadModal';
import PlayerDetailModal from '../components/PlayerDetailModal';
import ShareFormationModal from '../components/ShareFormationModal.jsx';
import PlayerQuarterStatusPanel from '../components/PlayerQuarterStatusPanel';
import { formatMatch } from '../utils/matchInfo';
import { compareByPosition } from '../utils/positions';
import { usePageNavigation } from '../hooks/usePageNavigation.js';
import { useFormationManager } from '../hooks/useFormationManager.js';
import { useFormationShare } from '../hooks/useFormationShare.js';
import toast from 'react-hot-toast';
import LoadingOverlay from '../components/common/LoadingOverlay.jsx';

const FormationPage = ({ team, teamId }) => {
  const { setActions } = useHeaderActions();
  const api = useApiClient();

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
  const [isQuarterPanelOpen, setIsQuarterPanelOpen] = useState(false);
  const [isPlayerDetailModalOpen, setIsPlayerDetailModalOpen] = useState(false);
  const [selectedPlayerSlot, setSelectedPlayerSlot] = useState(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  // 포메이션 초기화 시 실행될 콜백
  const onResetConfirm = () => {
    resetFormation();
    resetFormationName(); // 훅에서 가져온 함수 호출
    setReferees({ 1: '', 2: '', 3: '', 4: '' });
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
  });

  const teamName = team.name;
  const matchSummary = formatMatch(currentMatch);
  const { isSharing, capturingQuarter, shareQuarters } = useFormationShare({
    teamName,
    pitchElement: pitchRef,
    setActiveQuarter,
  });

  // 패널이 열렸을 때 배경 스크롤을 막는 useEffect
  useEffect(() => {
    if (isQuarterPanelOpen) {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      // 패널이 닫히면 스크롤을 복원합니다.
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    }

    // 컴포넌트가 언마운트될 때 스크롤을 복원하는 cleanup 함수
    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, [isQuarterPanelOpen]);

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

  // [핵심 수정] 현재 "활성화된 쿼터"에 배정된 선수 ID 목록 생성
  const assignedPlayerIds = (formationsByQuarter[activeQuarter] || [])
    .map((player) => player.dbPlayerId) // dbPlayerId 목록 추출
    .filter((id) => id !== null); // null이 아닌 유효한 ID만 필터링

  // [핵심 추가] 배정 가능한 선수 목록 생성
  const availablePlayers = teamPlayers
    .filter(
      (player) => !assignedPlayerIds.includes(player.id) // player.id는 dbPlayerId와 동일
    )
    .sort(compareByPosition);

  const handleShare = (quarters) => {
    setIsShareModalOpen(false);
    shareQuarters(quarters);
  };

  return (
    <div className="relative flex w-full h-full overflow-x-hidden">
      <LoadingOverlay
        isActive={isLoadingFormation}
        mainText="포메이션 불러오는 중..."
        subText="선택하신 포메이션을 적용하고 있습니다."
      />
      {/* 💡 [수정] 공통 로딩 오버레이 컴포넌트 사용 */}
      <LoadingOverlay isActive={isProcessing} mainText="포메이션 저장 중..." subText="잠시만 기다려주세요." />
      <LoadingOverlay isActive={isSharing} mainText="포메이션 이미지 생성 중..." subText="잠시만 기다려주세요." />

      <div
        className={`flex-1 transition-all duration-300 ease-in-out ${
          isQuarterPanelOpen ? 'w-2/3 overflow-hidden' : 'w-full'
        }`}
      >
        <div className="px-4.5 py-1 flex justify-between items-center">
          {/* 1. 팀 이름 (왼쪽 정렬) */}
          <h2 className="text-title font-bold flex items-center text-ink shrink">
            <Shirt className="w-7 h-7 mr-2" />
            {teamName}

            {currentFormationName && (
              <span className="ml-2 text-sm font-medium text-ink-2">{currentFormationName}</span>
            )}
          </h2>
          {/* 2. 기능 버튼 그룹 (오른쪽 정렬) */}
          <div className="flex items-center shrink-0">
            {/* 초기화 버튼 */}
            <button
              onClick={handleReset}
              className="w-11 h-11 grid place-items-center text-ink-2 hover:text-ink rounded-full transition duration-150"
              aria-label="포메이션 초기화"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
            {/* 공유 버튼 */}
            <button
              onClick={() => {
                setIsShareModalOpen(true);
              }}
              className="w-11 h-11 grid place-items-center text-ink-2 hover:text-ink rounded-full transition duration-150"
              aria-label="포메이션 공유"
            >
              <Share2 className="w-5 h-5" />
            </button>
            {/* 저장 버튼 */}
            <button
              onClick={handleSave}
              className="w-11 h-11 grid place-items-center text-accent-text rounded-full transition duration-150"
              aria-label="포메이션 저장"
            >
              <Download className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 저장된 경기 정보 */}
        {matchSummary && <p className="px-4.5 pb-1 text-label text-ink-2 truncate">{matchSummary}</p>}

        {/* 쿼터 선택 UI */}
        <div className="mx-4.5 mt-1 mb-3 p-0.75 grid grid-cols-4 rounded-control bg-surface-1">
          {[1, 2, 3, 4].map((q) => (
            <button
              key={q}
              onClick={() => setActiveQuarter(q)}
              className={`h-11 rounded-[9px] text-body font-bold transition-colors ${
                activeQuarter === q
                  ? 'bg-surface-3 text-ink'
                  : 'text-ink-2'
              }`}
            >
              {q}Q
            </button>
          ))}
        </div>

        {/* 축구장 컴포넌트를 배치합니다. */}
        <div className="px-4.5 pb-4">
          <FootballPitch ref={setPitchRef}>
            {/* 쿼터 정보 표시 (이미지 캡처 시에만 보임) */}
            {capturingQuarter && (
              <div className="absolute top-2 left-2 z-20 bg-black/60 text-white text-xs font-bold p-2 rounded-small flex items-center justify-center">
                {capturingQuarter}Q
              </div>
            )}
            {/* 심판 정보 입력 UI */}
            <div className="absolute top-2 right-2 z-20 flex items-center space-x-2 bg-black/55 p-2 rounded-small">
              <span className="text-white font-bold text-xs shrink-0">심판:</span>
              <input
                type="text"
                value={referees[activeQuarter] || ''}
                onChange={(e) => setReferees((prev) => ({ ...prev, [activeQuarter]: e.target.value }))}
                placeholder={capturingQuarter ? '' : '이름 입력'} // 이미지에 안내 문구가 찍히지 않게 합니다.
                maxLength="4"
                className="bg-transparent text-white text-xs w-12 border-b border-dashed border-white/40 focus:outline-none focus:border-accent-text transition-colors"
                disabled={!!capturingQuarter}
              />
            </div>
            {/* 11명 선수 아이콘 렌더링 (formationsByQuarter 상태 사용) */}
            {formationsByQuarter[activeQuarter]?.map((player) => {
              return (
                <div
                  key={player.id}
                  // 이미지로 만드는 중에는 이동 효과가 끝나기 전에 찍히지 않도록 바로 옮깁니다.
                  className={`absolute ${
                    player.id === draggingId || capturingQuarter
                      ? ''
                      : 'transition-[left,top] duration-500 ease-spring motion-reduce:transition-none'
                  }`}
                  // [핵심] 드래그 시작 이벤트 핸들러를 이 div로 이동/적용합니다.
                  onMouseDown={(e) => handleMouseDown(e, player.id)}
                  onTouchStart={(e) => handleMouseDown(e, player.id)} // 모바일 터치 이벤트 대비
                  onClick={() => {
                    // 드래그로 위치를 옮긴 직후에는 창을 열지 않습니다.
                    if (isDragClick()) return;

                    if (player.dbPlayerId) {
                      // Case 1: 선수가 할당되어 있음 -> 상세/수정/삭제 모달 띄우기
                      setSelectedPlayerSlot(player);
                      setIsPlayerDetailModalOpen(true);
                    } else {
                      // Case 2: 슬롯만 있음 -> 선수 목록 모달 띄우기 (기존 로직)
                      handleSlotClick(player.id, player.posKey);
                    }
                  }}
                  style={{
                    top: `${player.y}%`,
                    left: `${player.x}%`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: player.id === draggingId ? 10 : 1, // 드래그 중인 요소를 위로 올림
                    touchAction: 'none', // ⚽️ 드래그 중 브라우저의 스크롤/새로고침 동작 방지
                  }}
                >
                  <PlayerIcon player={player} isDragging={player.id === draggingId} />
                </div>
              );
            })}
          </FootballPitch>

          {/* PlayerListPanel Modal 구현 */}
          {activeSlot && (
            <PlayerListModal
              isOpen={!!activeSlot}
              onClose={() => handleSlotClick(null)}
              title={`'${activeSlot.posKey}' 포지션 선수 배정`}
            >
              <PlayerListPanel
                allPlayers={availablePlayers}
                loading={playersLoading}
                // 클릭된 선수를 activeSlot에 배정하는 함수 연결
                onPlayerClick={(player) => handleAssignPlayer(activeSlot.id, player)}
              />
            </PlayerListModal>
          )}

          {/* 포메이션 불러오기 모달 */}
          <FormationLoadModal
            isOpen={isLoadModalOpen}
            onClose={handleCloseLoadModal}
            savedFormations={savedFormations}
            onLoad={handleSelectFormation}
            onDelete={handleDeleteFormation}
            loadError={loadError}
          />

          {/* 포메이션 이름 입력 모달 */}
          <FormationNameModal
            isOpen={isSaveModalOpen}
            onClose={handleCloseSaveModal}
            onConfirm={handleConfirmSave} // 저장 로직 연결
            value={newFormationName}
            onChange={(e) => setNewFormationName(e.target.value)}
            match={newMatch}
            onMatchChange={setNewMatch}
          />

          {/* 선수 상세 정보/수정/삭제 모달 */}
          <PlayerDetailModal
            isOpen={isPlayerDetailModalOpen}
            onClose={handleClosePlayerDetailModal}
            selectedSlot={selectedPlayerSlot}
            onRemove={handleRemovePlayerFromSlot} // 삭제 로직 연결
            onModify={handleModifyPlayer} // 수정 로직 연결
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
        </div>
      </div>

      {/* 💡 [추가] 공통 확인 다이얼로그 렌더링 */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={() => {
          confirmDialog.onConfirm();
          setConfirmDialog({ ...confirmDialog, isOpen: false });
        }}
        // 💡 [수정] onClose도 상태에 저장된 함수를 호출하도록 변경
        onClose={() => {
          if (confirmDialog.onClose) {
            confirmDialog.onClose();
          }
          setConfirmDialog({ ...confirmDialog, isOpen: false });
        }}
        confirmText={confirmDialog.confirmText}
        cancelText={confirmDialog.cancelText}
      />

      {/* 💡 [수정] 패널 열기/닫기 버튼 그룹 */}
      {/* 열기 버튼 */}
      <button
        onClick={() => setIsQuarterPanelOpen(true)}
        className={`absolute top-1/2 right-0 transform -translate-y-1/2 z-30
                    bg-surface-2 
                    p-2 rounded-l-control text-ink-2 hover:text-ink 
                    transition-all duration-300 ease-in-out
                    ${isQuarterPanelOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        aria-label="선수별 쿼터 현황 보기"
      >
        <PanelRightOpen className="w-5 h-5" />
      </button>

      {/* 💡 [추가] 닫기 버튼 */}
      <button
        onClick={() => setIsQuarterPanelOpen(false)}
        className={`absolute top-1/2 transform -translate-y-1/2 z-30
                    bg-surface-2 
                    p-2 rounded-l-control text-ink-2 hover:text-ink 
                    transition-all duration-300 ease-in-out
                    right-[60%] sm:right-67
                    ${isQuarterPanelOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        aria-label="패널 닫기"
      >
        <X className="w-5 h-5" />
      </button>

      {/* 💡 [추가] 패널이 열렸을 때 표시될 반투명 배경(Backdrop) */}
      {isQuarterPanelOpen && (
        <div
          className="absolute inset-0 bg-black/50 z-20" // 패널(z-30)보다 낮은 z-index
          onClick={() => setIsQuarterPanelOpen(false)}
        />
      )}

      {/* 💡 [추가] 선수별 쿼터 현황 패널 렌더링 */}
      <PlayerQuarterStatusPanel
        isOpen={isQuarterPanelOpen}
        formationsByQuarter={formationsByQuarter}
        teamPlayers={teamPlayers}
      />
    </div>
  );
};

export default FormationPage;
