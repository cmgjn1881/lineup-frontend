// src/pages/TeamDetailPage.jsx

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApiClient } from '../api/ApiClient';
import ConfirmDialog from '../components/common/ConfirmDialog';
import DeleteSelectedButton from '../components/common/DeleteSelectedButton';
import FloatingBar from '../components/common/FloatingBar';
import LoadError from '../components/common/LoadError';
import LoadingOverlay from '../components/common/LoadingOverlay';
import MoreMenu from '../components/common/MoreMenu';
import SelectableItem from '../components/common/SelectableItem';
import { ShimmerLine } from '../components/common/Shimmer';
import EmptyState from '../components/EmptyState';
import FormationCardSkeleton from '../components/FormationCardSkeleton';
import FormationListSkeleton from '../components/FormationListSkeleton';
import FormationThumbnail from '../components/FormationThumbnail';
import TeamBadge from '../components/TeamBadge';
import TeamNameModal from '../components/TeamNameModal';
import { useHeaderActions } from '../context/HeaderActionsContext.jsx';
import { useFormationList } from '../hooks/useFormationList';
import { useSelection } from '../hooks/useSelection';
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
      <SelectableItem
        name={name}
        isSelected={isSelected}
        onToggle={() => onToggle(formationId)}
        className="relative block min-w-0"
        checkClassName="absolute left-2 top-2 size-6.5 *:size-4.5"
        uncheckedClassName="border-white/80 bg-black/50"
      >
        {content}
      </SelectableItem>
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

const PRELOAD_DISTANCE = '600px'; // 바닥에 닿기 전에 다음 페이지를 미리 불러옵니다.

// 다음 페이지가 들어올 자리. 화면에 가까워지면 onReach를 부릅니다.
// 불러온 뒤에도 여전히 가까우면 이어서 불러오도록, 부모가 불러올 때마다 key를 바꿔 새로 만듭니다.
const NextPagePlaceholder = ({ onReach }) => {
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && onReach(), {
      root: ref.current.closest('main'), // 스크롤되는 영역
      rootMargin: PRELOAD_DISTANCE,
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [onReach]);

  return (
    <>
      <FormationCardSkeleton ref={ref} />
      <FormationCardSkeleton />
    </>
  );
};

const TeamDetailPage = ({ team, teamId }) => {
  const api = useApiClient();
  const navigate = useNavigate();
  const { setActions } = useHeaderActions();
  const { formations, totalCount, loadId, hasNext, error, setError, reload, loadMore, loadAll } =
    useFormationList(teamId);
  const [playerCount, setPlayerCount] = useState(null); // 불러오지 못하면 undefined
  // 삭제할 라인업 고르기
  const { isSelecting, selectedIds, setSelectedIds, startSelecting, stopSelecting, toggleSelected } = useSelection();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoadingAll, setIsLoadingAll] = useState(false); // 모두 선택하려고 나머지를 불러오는 중
  // 헤더의 점 세 개 메뉴: 팀 이름 수정과 팀 삭제
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleteTeamOpen, setIsDeleteTeamOpen] = useState(false);
  const [isDeletingTeam, setIsDeletingTeam] = useState(false);
  const isMountedRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setActions(
      <MoreMenu
        name={team.name}
        items={[
          { label: '팀 이름 수정', icon: <Pencil />, onSelect: () => setIsRenaming(true) },
          { label: '팀 삭제', icon: <Trash2 />, onSelect: () => setIsDeleteTeamOpen(true), isDanger: true },
        ]}
        className="text-ink"
      />
    );
    return () => setActions(null);
  }, [setActions, team.name]);

  const handleRename = async (newName) => {
    try {
      const { data } = await api.updateTeam(teamId, newName);
      toast.success('팀 이름을 수정했습니다.');
      if (!isMountedRef.current) return ''; // 저장하는 동안 뒤로 갔으면 화면을 옮기지 않습니다.
      setIsRenaming(false);
      // 팀 정보는 주소의 state로 전달되므로(useTeam), 새 이름으로 바꿔 둡니다.
      navigate(`/teams/${teamId}`, { replace: true, state: { team: { ...team, name: data.name } } });
      return '';
    } catch (err) {
      return err.response?.data?.message || '팀 이름을 수정하지 못했습니다.';
    }
  };

  const handleDeleteTeam = async () => {
    setIsDeleteTeamOpen(false);
    setIsDeletingTeam(true);
    try {
      await api.deleteTeam(teamId);
      toast.success(`팀 '${team.name}'이(가) 성공적으로 삭제되었습니다.`);
      if (isMountedRef.current) navigate('/teams', { replace: true }); // 뒤로 가도 지운 팀이 열리지 않습니다.
    } catch (err) {
      toast.error(err.response?.data?.message || '팀 삭제에 실패했습니다. (권한 없음 확인)');
      setIsDeletingTeam(false);
    }
  };

  const fetchPlayerCount = useCallback(() => {
    api
      .getTeamPlayers(teamId)
      .then((res) => setPlayerCount(res.data.length))
      .catch((err) => {
        console.error('선수 목록 조회 실패:', err);
        setPlayerCount((prev) => prev ?? undefined);
      });
  }, [api, teamId]);

  useEffect(fetchPlayerCount, [fetchPlayerCount]);

  const handleRetry = () => {
    setError(null);
    reload();
    fetchPlayerCount();
  };

  // 이미 불러온 목록이 있으면 다시 불러오기에 실패해도 목록은 그대로 보여줍니다.
  const isLoadFailed = error === 'list' && formations === null;
  const hasFormations = formations?.length > 0;

  // 목록을 다시 불러온 뒤 없어진 라인업은 선택에서도 빠집니다.
  const selectedFormations = formations?.filter(({ formationId }) => selectedIds.includes(formationId)) ?? [];

  const isAllSelected = hasFormations && !hasNext && selectedFormations.length === formations.length;
  const isBusy = isDeleting || isLoadingAll;

  // 아직 불러오지 않은 라인업도 선택되도록 나머지를 먼저 불러옵니다.
  const toggleAll = async () => {
    if (isAllSelected) {
      setSelectedIds([]);
      return;
    }
    setIsLoadingAll(true);
    const all = await loadAll();
    setIsLoadingAll(false);
    if (all) setSelectedIds(all.map(({ formationId }) => formationId));
    else if (all === null) toast.error('라인업을 모두 불러오지 못했습니다.');
  };

  const handleConfirmDelete = async () => {
    setIsConfirmOpen(false);
    setIsDeleting(true);

    try {
      await api.deleteFormations(selectedFormations.map(({ formationId }) => formationId));
      await reload();
      toast.success(`라인업 ${selectedFormations.length}개를 삭제했습니다.`);
      stopSelecting();
    } catch (err) {
      console.error('라인업 삭제 실패:', err);
      toast.error(err.response?.data?.message || '라인업을 삭제하지 못했습니다.');
      await reload(); // 다른 기기에서 이미 지운 라인업 때문일 수 있습니다.
    }
    setIsDeleting(false);
  };

  return (
    <div className="px-4.5 pb-24">
      <LoadingOverlay isActive={isDeletingTeam} mainText="팀 삭제 중..." subText="잠시만 기다려주세요." />
      <div className="pt-1 flex items-center gap-3.5">
        <TeamBadge size="lg" />
        <div className="grow min-w-0">
          <h1 className="text-headline leading-snug font-bold tracking-tight text-ink truncate">{team.name}</h1>
          {!isLoadFailed &&
            (playerCount === null ? (
              <ShimmerLine className="h-5" barClassName="w-[60%] h-2.5" />
            ) : (
              <p className="min-h-5 text-[13px] text-ink-3">{playerCount !== undefined && `선수 ${playerCount}명`}</p>
            ))}
        </div>
      </div>

      <Link
        to={`/teams/${teamId}/players`}
        state={{ team }}
        className="mt-4 h-10.5 rounded-control bg-surface-2 text-sm font-bold text-ink flex items-center justify-center transition duration-150 active:scale-98"
      >
        선수 관리
      </Link>

      {formations !== null && (
        <div
          className={`mt-4 h-11 flex items-center justify-between border-b ${
            formations.length === 0 ? 'border-transparent' : 'border-line'
          }`}
        >
          <h2 className="text-body font-semibold text-ink">라인업 {totalCount}</h2>
          {hasFormations && (
            <div className="-mr-2 flex gap-1">
              {isSelecting && (
                <ListButton onClick={toggleAll} disabled={isBusy}>
                  {isAllSelected ? '모두 해제' : '모두 선택'}
                </ListButton>
              )}
              <ListButton onClick={isSelecting ? stopSelecting : startSelecting} disabled={isBusy}>
                {isSelecting ? '취소' : '선택'}
              </ListButton>
            </div>
          )}
        </div>
      )}

      {error === 'list' && <LoadError onRetry={handleRetry} />}

      {isLoadFailed ? null : formations === null ? (
        <FormationListSkeleton />
      ) : hasFormations ? (
        <>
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
            {hasNext && !error && <NextPagePlaceholder key={loadId} onReach={loadMore} />}
          </div>
          {error === 'more' && <LoadError onRetry={() => setError(null)} />}
        </>
      ) : (
        <EmptyState
          title="첫 라인업을 만들어 보세요"
          description={'쿼터별로 선수를 배치하고 저장하면\n여기에 썸네일로 모여요'}
        />
      )}

      <FloatingBar>
        {isSelecting && hasFormations ? (
          <DeleteSelectedButton
            count={selectedFormations.length}
            unit="개"
            emptyText="삭제할 라인업을 선택하세요"
            isDeleting={isDeleting}
            disabled={isLoadingAll}
            onClick={() => setIsConfirmOpen(true)}
          />
        ) : !isLoadFailed && (
          <Link
            to={`/teams/${teamId}/formation`}
            state={{ team }}
            className="h-11.5 pl-3.5 pr-4.5 rounded-full bg-white text-black text-sm font-bold flex items-center gap-1 transition duration-150 active:scale-98"
          >
            <Plus className="w-5 h-5" strokeWidth={2.4} />새 라인업
          </Link>
        )}
      </FloatingBar>

      {isRenaming && (
        <TeamNameModal currentName={team.name} onClose={() => setIsRenaming(false)} onSubmit={handleRename} />
      )}

      <ConfirmDialog
        isOpen={isDeleteTeamOpen}
        onClose={() => setIsDeleteTeamOpen(false)}
        onConfirm={handleDeleteTeam}
        title="팀 삭제"
        message={`정말로 '${team.name}' 팀을 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`}
        confirmText="삭제"
      />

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
