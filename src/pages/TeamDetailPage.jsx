// src/pages/TeamDetailPage.jsx

import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleX, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApiClient } from '../api/ApiClient';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Skeleton from '../components/common/Skeleton';
import FormationThumbnail from '../components/FormationThumbnail';
import TeamBadge from '../components/TeamBadge';
import { useHeaderActions } from '../context/HeaderActionsContext.jsx';
import { formatShortDate, isUpcoming } from '../utils/matchInfo';

const FormationCard = ({ formation, team, onDelete }) => {
  const { formationId, name, thumbnail, filledQuarters = 0, matchAt, opponent } = formation;
  const isInProgress = filledQuarters < 4 && isUpcoming(matchAt);

  return (
    <div className="relative min-w-0">
      <Link
        to={`/teams/${team.teamId}/formation/${formationId}`}
        state={{ team }}
        className="block transition duration-150 active:scale-98"
      >
        <FormationThumbnail points={thumbnail} className="w-full rounded-control" />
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
      </Link>
      {isInProgress && (
        <span className="absolute left-2 top-2 h-4.75 px-1.5 rounded-tag bg-[rgba(20,10,40,0.85)] text-caption leading-4.75 font-bold text-accent-text pointer-events-none">
          작성 중
        </span>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(formation)}
          className="absolute right-1 top-1 w-11 h-11 grid place-items-center"
          aria-label={`${name} 삭제`}
        >
          <CircleX className="w-7 h-7 rounded-full bg-black/70 text-danger" />
        </button>
      )}
    </div>
  );
};

const TeamDetailPage = ({ team, teamId }) => {
  const api = useApiClient();
  const { setActions } = useHeaderActions();
  const [formations, setFormations] = useState(null); // 불러오기 전에는 null
  const [playerCount, setPlayerCount] = useState(null);
  const [error, setError] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [formationToDelete, setFormationToDelete] = useState(null);

  const fetchFormations = useCallback(async () => {
    try {
      const res = await api.getFormationList(teamId);
      setFormations(res.data);
      setError('');
    } catch (err) {
      console.error('포메이션 목록 조회 실패:', err);
      setFormations((prev) => prev ?? []);
      setError('라인업을 불러오지 못했습니다.');
    }
  }, [api, teamId]);

  useEffect(() => {
    fetchFormations();
    api
      .getTeamPlayers(teamId)
      .then((res) => setPlayerCount(res.data.length))
      .catch((err) => console.error('선수 목록 조회 실패:', err));
  }, [api, teamId, fetchFormations]);

  const hasFormations = formations?.length > 0;

  useEffect(() => {
    if (!hasFormations) return;
    setActions(
      <button
        type="button"
        onClick={() => setIsEditing((prev) => !prev)}
        className="h-11 px-3 text-body font-semibold text-ink-2 hover:text-ink"
      >
        {isEditing ? '완료' : '편집'}
      </button>
    );
    return () => setActions(null);
  }, [setActions, hasFormations, isEditing]);

  const handleConfirmDelete = async () => {
    const { formationId, name } = formationToDelete;
    setFormationToDelete(null);

    try {
      await api.deleteFormation(formationId);
      toast.success(`포메이션 "${name}"이(가) 성공적으로 삭제되었습니다.`);
      fetchFormations();
    } catch (err) {
      console.error(err);
      toast.error('포메이션 삭제에 실패했습니다.');
    }
  };

  return (
    <div className="px-4.5 pb-24">
      <div className="pt-1 flex items-center gap-3.5">
        <TeamBadge name={team.name} size="lg" />
        <div className="min-w-0">
          <h1 className="text-headline leading-snug font-bold tracking-tight text-ink truncate">{team.name}</h1>
          <p className="min-h-5 text-[13px] text-ink-3">{playerCount !== null && `선수 ${playerCount}명`}</p>
        </div>
      </div>

      <Link
        to={`/teams/${teamId}/players`}
        state={{ team }}
        className="mt-4 h-10.5 rounded-control bg-surface-2 text-sm font-bold text-ink flex items-center justify-center transition duration-150 active:scale-98"
      >
        선수 관리
      </Link>

      <h2 className="mt-6 pb-3 border-b border-line text-body font-semibold text-ink">
        라인업 {formations && formations.length}
      </h2>

      {error && <p className="pt-4 text-sm text-danger">{error}</p>}

      {formations === null ? (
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
              onDelete={isEditing ? setFormationToDelete : undefined}
            />
          ))}
        </div>
      ) : (
        !error && (
          <p className="py-12 text-center text-sm leading-relaxed text-ink-2">
            아직 라인업이 없어요.
            <br />새 라인업을 눌러 첫 라인업을 짜 보세요.
          </p>
        )
      )}

      {/* 화면 아래에 떠 있는 버튼. 넓은 화면에서도 본문 너비 안에 둡니다. */}
      <div className="fixed inset-x-0 bottom-5 z-10 md:max-w-md md:mx-auto px-4.5 flex justify-end pointer-events-none">
        <Link
          to={`/teams/${teamId}/formation`}
          state={{ team }}
          className="h-11.5 pl-3.5 pr-4.5 rounded-full bg-white text-black text-sm font-bold flex items-center gap-1 shadow-[0_6px_20px_rgba(0,0,0,0.5)] pointer-events-auto transition duration-150 active:scale-98"
        >
          <Plus className="w-5 h-5" strokeWidth={2.4} />새 라인업
        </Link>
      </div>

      <ConfirmDialog
        isOpen={!!formationToDelete}
        onClose={() => setFormationToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="포메이션 삭제"
        message={`포메이션 "${formationToDelete?.name}"을(를) 정말로 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`}
        confirmText="삭제"
      />
    </div>
  );
};

export default TeamDetailPage;
