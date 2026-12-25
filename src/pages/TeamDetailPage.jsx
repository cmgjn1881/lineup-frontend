// src/pages/TeamDetailPage.jsx

import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApiClient } from '../api/ApiClient';
import Button from '../components/common/Button';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Skeleton from '../components/common/Skeleton';
import EmptyState from '../components/EmptyState';
import FormationThumbnail from '../components/FormationThumbnail';
import TeamBadge from '../components/TeamBadge';
import { formatShortDate, isUpcoming } from '../utils/matchInfo';

// isSelecting이면 카드를 눌러 포메이션을 여는 대신 체크합니다.
const FormationCard = ({ formation, team, isSelecting, isSelected, onToggle }) => {
  const { formationId, name, thumbnail, filledQuarters = 0, matchAt, opponent } = formation;
  const isInProgress = filledQuarters < 4 && isUpcoming(matchAt);

  const content = (
    <>
      <FormationThumbnail
        points={thumbnail}
        className={`w-full rounded-control ${isSelected ? 'outline-2 outline-accent' : ''}`}
      />
      <p className="mt-2 text-sm font-semibold text-ink truncate">{name}</p>
      {/* 상대 팀 이름이 길면 이름만 줄이고 경기 날짜는 항상 보여줍니다. */}
      <p className="mt-0.5 min-h-4.5 flex text-label text-ink-3">
        {opponent && <span className="truncate">vs {opponent}</span>}
        {matchAt && (
          <span className="shrink-0 whitespace-pre">
            {opponent && ' · '}
            {formatShortDate(matchAt)}
          </span>
        )}
      </p>
      {isInProgress && (
        <span
          className={`absolute top-2 h-4.75 px-1.5 rounded-tag bg-[rgba(20,10,40,0.85)] text-caption leading-4.75 font-bold text-accent-text pointer-events-none ${
            isSelecting ? 'right-2' : 'left-2'
          }`}
        >
          작성 중
        </span>
      )}
    </>
  );

  if (isSelecting) {
    return (
      <label className="relative block min-w-0 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggle(formationId)}
          aria-label={`${name} 선택`}
          className="peer sr-only"
        />
        {content}
        <span
          aria-hidden="true"
          className={`absolute left-2 top-2 size-6.5 grid place-items-center rounded-small border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-text ${
            isSelected ? 'border-accent bg-accent text-white' : 'border-white/80 bg-black/50'
          }`}
        >
          {isSelected && <Check className="w-4.5 h-4.5" strokeWidth={3} />}
        </span>
      </label>
    );
  }

  return (
    <Link
      to={`/teams/${team.teamId}/formation/${formationId}`}
      state={{ team }}
      className="relative block min-w-0 transition duration-150 active:scale-98"
    >
      {content}
    </Link>
  );
};

const ListButton = (props) => (
  <button
    type="button"
    {...props}
    className="h-11 px-2 text-sm font-semibold text-ink-2 hover:text-ink disabled:opacity-40"
  />
);

const LoadError = ({ onRetry }) => (
  <p role="alert" className="pt-11.5 pb-7 text-center text-sm text-ink-2">
    정보를 불러오지 못했어요
    <button type="button" onClick={onRetry} className="h-11 px-2 font-semibold text-accent-text">
      다시 시도
    </button>
  </p>
);

const TeamDetailPage = ({ team, teamId }) => {
  const api = useApiClient();
  const [formations, setFormations] = useState(null); // 불러오기 전에는 null
  const [playerCount, setPlayerCount] = useState(null);
  const [hasError, setHasError] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false); // 삭제할 라인업을 고르는 중
  const [selectedIds, setSelectedIds] = useState([]);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchFormations = useCallback(async () => {
    try {
      const res = await api.getFormationList(teamId);
      setFormations(res.data);
      setHasError(false);
    } catch (err) {
      console.error('포메이션 목록 조회 실패:', err);
      setHasError(true);
    }
  }, [api, teamId]);

  const fetchAll = useCallback(() => {
    fetchFormations();
    api
      .getTeamPlayers(teamId)
      .then((res) => setPlayerCount(res.data.length))
      .catch((err) => console.error('선수 목록 조회 실패:', err));
  }, [api, teamId, fetchFormations]);

  useEffect(fetchAll, [fetchAll]);

  const handleRetry = () => {
    setHasError(false);
    fetchAll();
  };

  // 이미 불러온 목록이 있으면 다시 불러오기에 실패해도 목록은 그대로 보여줍니다.
  const isLoadFailed = hasError && formations === null;
  const hasFormations = formations?.length > 0;

  // 목록을 다시 불러온 뒤 없어진 라인업은 선택에서도 빠집니다.
  const selectedFormations = formations?.filter(({ formationId }) => selectedIds.includes(formationId)) ?? [];

  const isAllSelected = hasFormations && selectedFormations.length === formations.length;

  const toggleAll = () => setSelectedIds(isAllSelected ? [] : formations.map(({ formationId }) => formationId));

  const toggleSelecting = () => {
    setSelectedIds([]);
    setIsSelecting((prev) => !prev);
  };

  const toggleSelected = (formationId) =>
    setSelectedIds((prev) =>
      prev.includes(formationId) ? prev.filter((id) => id !== formationId) : [...prev, formationId]
    );

  // 서버에는 한 개씩 지우는 API만 있습니다. 실패한 라인업은 선택된 채로 남겨 다시 시도할 수 있게 합니다.
  const handleConfirmDelete = async () => {
    setIsConfirmOpen(false);
    setIsDeleting(true);

    const results = await Promise.allSettled(
      selectedFormations.map(({ formationId }) => api.deleteFormation(formationId))
    );
    const failures = results.filter(({ status }) => status === 'rejected');
    failures.forEach(({ reason }) => console.error('라인업 삭제 실패:', reason));

    await fetchFormations();
    setIsDeleting(false);
    if (failures.length > 0) {
      toast.error(`라인업 ${failures.length}개를 삭제하지 못했습니다.`);
      return;
    }
    toast.success(`라인업 ${results.length}개를 삭제했습니다.`);
    setSelectedIds([]);
    setIsSelecting(false);
  };

  return (
    <div className="px-4.5 pb-24">
      <div className="pt-1 flex items-center gap-3.5">
        <TeamBadge size="lg" />
        <div className="min-w-0">
          <h1 className="text-headline leading-snug font-bold tracking-tight text-ink truncate">{team.name}</h1>
          {!isLoadFailed && (
            <p className="min-h-5 text-[13px] text-ink-3">{playerCount !== null && `선수 ${playerCount}명`}</p>
          )}
        </div>
      </div>

      <Link
        to={`/teams/${teamId}/players`}
        state={{ team }}
        className="mt-4 h-10.5 rounded-control bg-surface-2 text-sm font-bold text-ink flex items-center justify-center transition duration-150 active:scale-98"
      >
        선수 관리
      </Link>

      {!isLoadFailed && (
        <div
          className={`mt-4 h-11 flex items-center justify-between border-b ${
            formations?.length === 0 ? 'border-transparent' : 'border-line'
          }`}
        >
          <h2 className="text-body font-semibold text-ink">라인업 {formations && formations.length}</h2>
          {hasFormations && (
            <div className="-mr-2 flex gap-1">
              {isSelecting && (
                <ListButton onClick={toggleAll} disabled={isDeleting}>
                  {isAllSelected ? '모두 해제' : '모두 선택'}
                </ListButton>
              )}
              <ListButton onClick={toggleSelecting} disabled={isDeleting}>
                {isSelecting ? '취소' : '선택'}
              </ListButton>
            </div>
          )}
        </div>
      )}

      {hasError && <LoadError onRetry={handleRetry} />}

      {isLoadFailed ? null : formations === null ? (
        <div className="pt-4 grid grid-cols-2 gap-x-2.5 gap-y-4">
          {[1, 2, 3, 4].map((key) => (
            <Skeleton key={key} className="aspect-2/3 rounded-control" />
          ))}
        </div>
      ) : hasFormations ? (
        <div className="pt-4 grid grid-cols-2 gap-x-2.5 gap-y-4">
          {formations.map((formation) => (
            <FormationCard
              key={formation.formationId}
              formation={formation}
              team={team}
              isSelecting={isSelecting}
              isSelected={isSelecting && selectedIds.includes(formation.formationId)}
              onToggle={toggleSelected}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="첫 라인업을 만들어 보세요"
          description={'쿼터별로 선수를 배치하고 저장하면\n여기에 썸네일로 모여요'}
        />
      )}

      {/* 화면 아래에 떠 있는 버튼. 넓은 화면에서도 본문 너비 안에 둡니다. */}
      <div className="fixed inset-x-0 bottom-5 z-10 md:max-w-md md:mx-auto px-4.5 flex justify-end pointer-events-none">
        {isSelecting && hasFormations ? (
          <Button
            variant="danger"
            onClick={() => setIsConfirmOpen(true)}
            disabled={selectedFormations.length === 0 || isDeleting}
            className="w-full pointer-events-auto shadow-[0_6px_20px_rgba(0,0,0,0.5)] disabled:opacity-100 disabled:bg-surface-3 disabled:text-ink-3"
          >
            {isDeleting
              ? '삭제 중...'
              : selectedFormations.length > 0
                ? `${selectedFormations.length}개 삭제`
                : '삭제할 라인업을 선택하세요'}
          </Button>
        ) : !isLoadFailed && (
          <Link
            to={`/teams/${teamId}/formation`}
            state={{ team }}
            className="h-11.5 pl-3.5 pr-4.5 rounded-full bg-white text-black text-sm font-bold flex items-center gap-1 shadow-[0_6px_20px_rgba(0,0,0,0.5)] pointer-events-auto transition duration-150 active:scale-98"
          >
            <Plus className="w-5 h-5" strokeWidth={2.4} />새 라인업
          </Link>
        )}
      </div>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title="라인업 삭제"
        message={`선택한 라인업 ${selectedFormations.length}개를 정말로 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`}
        confirmText="삭제"
      />
    </div>
  );
};

export default TeamDetailPage;
