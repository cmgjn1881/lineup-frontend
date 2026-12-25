// src/pages/HomePage.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { CircleX, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApiClient } from '../api/ApiClient';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Skeleton from '../components/common/Skeleton';
import Button from '../components/common/Button';
import EmptyState from '../components/EmptyState';
import NoMatchCard from '../components/NoMatchCard';
import TeamBadge from '../components/TeamBadge';
import TeamNameModal from '../components/TeamNameModal';
import UpcomingMatchCard from '../components/UpcomingMatchCard';
import { findLatestFormation, findUpcomingMatch } from '../utils/matchInfo';

const MAX_TEAMS = 2; // 서버의 사용자당 팀 개수 제한과 같아야 합니다.

const HomePage = () => {
  const api = useApiClient();
  const [teams, setTeams] = useState(null); // 불러오기 전에는 null
  const [formationsByTeam, setFormationsByTeam] = useState({});
  const [error, setError] = useState('');
  const [sortOrder, setSortOrder] = useState('latest');
  const [isEditing, setIsEditing] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [teamToDelete, setTeamToDelete] = useState(null);

  const fetchTeams = useCallback(async () => {
    try {
      const res = await api.getTeams(sortOrder);
      setTeams(res.data);
      setError('');
    } catch {
      const errorMessage = '팀 목록을 불러오지 못했습니다. (세션 만료 가능성)';
      setTeams((prev) => prev ?? []);
      setError(errorMessage);
      toast.error(errorMessage);
    }
  }, [api, sortOrder]);

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  // 다가오는 경기와 라인업 개수를 보여주기 위해 팀별 포메이션을 불러옵니다.
  // 팀 목록이 먼저이므로, 실패하면 이 정보만 빼고 보여줍니다.
  useEffect(() => {
    if (!teams) return;

    let ignore = false;
    teams.forEach(async ({ teamId }) => {
      try {
        const res = await api.getFormationList(teamId);
        if (!ignore) setFormationsByTeam((prev) => ({ ...prev, [teamId]: res.data }));
      } catch (err) {
        console.error('포메이션 목록 조회 실패:', err);
      }
    });
    return () => {
      ignore = true;
    };
  }, [api, teams]);

  const handleCreateTeam = async (name) => {
    try {
      await api.createTeam(name);
      toast.success(`'${name}' 팀이 생성되었습니다.`);
      setIsAddOpen(false);
      setIsEditing(false);
      fetchTeams();
      return '';
    } catch (err) {
      return err.response?.data?.message || '팀 생성에 실패했습니다.';
    }
  };

  const handleConfirmDelete = async () => {
    const { teamId, name } = teamToDelete;
    setTeamToDelete(null);

    try {
      await api.deleteTeam(teamId);
      toast.success(`팀 '${name}'이(가) 성공적으로 삭제되었습니다.`);
      fetchTeams();
    } catch (err) {
      toast.error(err.response?.data?.message || '팀 삭제에 실패했습니다. (권한 없음 확인)');
    }
  };

  const canAddTeam = teams !== null && teams.length < MAX_TEAMS;
  const hasNoTeam = teams?.length === 0 && !error;
  const upcoming = findUpcomingMatch(teams ?? [], formationsByTeam);
  const latest = findLatestFormation(teams ?? [], formationsByTeam);
  // 모든 팀의 라인업을 불러온 뒤에만 경기가 없다고 안내합니다.
  const hasNoMatch = !upcoming && teams?.length > 0 && teams.every(({ teamId }) => formationsByTeam[teamId]);

  return (
    <div className="px-4.5 pb-6">
      {(upcoming || hasNoMatch) && (
        <section>
          <h2 className="mt-3 mb-3 text-title font-bold text-ink">다가오는 경기</h2>
          {upcoming ? (
            <UpcomingMatchCard formation={upcoming.formation} team={upcoming.team} />
          ) : (
            <NoMatchCard team={latest?.team ?? teams[0]} latest={latest} />
          )}
        </section>
      )}

      {hasNoTeam ? (
        <div className="-mx-4.5 pt-21 low:pt-4">
          <EmptyState title="첫 팀을 만들어 보세요" description={'팀을 만들고 선수를 등록하면\n쿼터별 라인업을 짤 수 있어요'}>
            <Button variant="neutral" onClick={() => setIsAddOpen(true)} className="mt-6 h-12 w-full">
              새 팀 만들기
            </Button>
          </EmptyState>
        </div>
      ) : (
        <section>
          <div className="mt-5 mb-1 min-h-9 flex items-center gap-1">
            <h2 className="grow text-title font-bold text-ink">내 팀</h2>
            {teams?.length > 1 && (
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="h-9 px-1 bg-canvas text-[13px] font-medium text-ink-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-small"
                aria-label="팀 목록 정렬"
              >
                <option value="latest">최신순</option>
                <option value="name">이름순</option>
              </select>
            )}
            {teams?.length > 0 && (
              <button
                type="button"
                onClick={() => setIsEditing((prev) => !prev)}
                className="h-9 pl-2 text-[13px] font-medium text-ink-3 hover:text-ink"
              >
                {isEditing ? '완료' : '편집'}
              </button>
            )}
          </div>

          {error && <p className="py-2 text-sm text-danger">{error}</p>}

          {teams === null ? (
            [1, 2].map((key) => (
              <div key={key} className="py-3 flex items-center gap-3">
                <Skeleton className="w-11 h-11 rounded-control" />
                <div className="space-y-2">
                  <Skeleton className="w-28 h-3 rounded-tag" />
                  <Skeleton className="w-20 h-2.5 rounded-tag" />
                </div>
              </div>
            ))
          ) : (
            teams.map((team) => (
              <div key={team.teamId} className="flex items-center">
                <Link
                  to={`/teams/${team.teamId}`}
                  state={{ team }}
                  className="grow min-w-0 py-3 flex items-center gap-3 transition duration-150 active:opacity-70"
                >
                  <TeamBadge />
                  <div className="min-w-0">
                    <p className="text-body font-semibold text-ink truncate">{team.name}</p>
                    <p className="mt-0.5 text-label text-ink-3">
                      {formationsByTeam[team.teamId] && `라인업 ${formationsByTeam[team.teamId].length} · `}
                      {team.createdAt.substring(0, 10).replaceAll('-', '.')} 생성
                    </p>
                  </div>
                </Link>
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => setTeamToDelete(team)}
                    className="w-11 h-11 -mr-3 grid place-items-center text-danger shrink-0"
                    aria-label={`팀 ${team.name} 삭제`}
                  >
                    <CircleX className="w-5 h-5" />
                  </button>
                )}
              </div>
            ))
          )}

          {canAddTeam && (
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="w-full py-3 flex items-center gap-3 text-body font-semibold text-ink-2 hover:text-ink transition duration-150 active:opacity-70"
            >
              <span className="w-11 h-11 grid place-items-center rounded-control border border-dashed border-surface-3">
                <Plus className="w-5 h-5" />
              </span>
              팀 추가하기
            </button>
          )}
          {teams?.length >= MAX_TEAMS && (
            <p className="py-3 text-label text-ink-3">팀은 최대 {MAX_TEAMS}개까지 만들 수 있어요.</p>
          )}
        </section>
      )}

      {isAddOpen && <TeamNameModal onClose={() => setIsAddOpen(false)} onSubmit={handleCreateTeam} />}
      <ConfirmDialog
        isOpen={!!teamToDelete}
        onClose={() => setTeamToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="팀 삭제"
        message={`정말로 '${teamToDelete?.name}' 팀을 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`}
        confirmText="삭제"
      />
    </div>
  );
};

export default HomePage;
