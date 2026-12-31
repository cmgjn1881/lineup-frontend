// src/pages/HomePage.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApiClient } from '../api/ApiClient';
import { ShimmerBox, ShimmerLine } from '../components/common/Shimmer';
import Button from '../components/common/Button';
import LoadError from '../components/common/LoadError';
import EmptyState from '../components/EmptyState';
import NoMatchCard from '../components/NoMatchCard';
import TeamBadge from '../components/TeamBadge';
import TeamNameModal from '../components/TeamNameModal';
import UpcomingMatchCard from '../components/UpcomingMatchCard';
import UpcomingMatchSkeleton from '../components/UpcomingMatchSkeleton';
import { findLatestFormation } from '../utils/matchInfo';

const MAX_TEAMS = 2; // 서버의 사용자당 팀 개수 제한과 같아야 합니다.

// 팀 이름 아래의 줄. 불러오는 동안에는 자리만 보여주고, 불러오지 못한 개수는 뺍니다.
const TeamSummary = ({ summary }) => {
  if (!summary) return <ShimmerLine className="mt-0.5 h-4.25" barClassName="w-[30%] h-2.5" />;

  const { playerCount, count } = summary;
  const parts = [playerCount !== undefined && `선수 ${playerCount}명`, count !== undefined && `라인업 ${count}개`];
  return <p className="mt-0.5 min-h-4.25 text-label text-ink-3">{parts.filter(Boolean).join(' · ')}</p>;
};

const HomePage = () => {
  const api = useApiClient();
  const [teams, setTeams] = useState(null); // 불러오기 전에는 null
  const [upcoming, setUpcoming] = useState(); // 다가오는 경기. 불러오기 전에는 undefined, 없으면 null
  const [isUpcomingFailed, setIsUpcomingFailed] = useState(false);
  const [summaries, setSummaries] = useState({}); // { [teamId]: { playerCount, count, latest } }
  const [isFailed, setIsFailed] = useState(false); // 팀 목록을 불러오지 못했는지
  const [isAddOpen, setIsAddOpen] = useState(false);

  const fetchTeams = useCallback(async () => {
    try {
      const res = await api.getTeams();
      setTeams(res.data);
      setIsFailed(false);
    } catch (err) {
      console.error('팀 목록 조회 실패:', err);
      setTeams((prev) => prev ?? []);
      setIsFailed(true);
    }
  }, [api]);

  const handleRetry = () => {
    setIsFailed(false);
    setTeams((prev) => (prev.length > 0 ? prev : null)); // 보던 목록이 없으면 로딩 화면을 보여줍니다.
    fetchTeams();
  };

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  // 다가오는 경기와, 팀별 선수 수·라인업 개수·가장 최근 라인업을 불러옵니다.
  // 카드가 중간에 바뀌지 않도록 모든 응답을 받은 뒤 한 번에 반영합니다.
  useEffect(() => {
    if (!teams?.length) return;

    let ignore = false;
    const fetchMatches = async () => {
      const [[match], pages, players] = await Promise.all([
        Promise.allSettled([api.getUpcomingFormation()]),
        Promise.allSettled(teams.map(({ teamId }) => api.getFormationPage(teamId, { size: 1 }))),
        Promise.allSettled(teams.map(({ teamId }) => api.getTeamPlayers(teamId))),
      ]);
      if (ignore) return;

      [match, ...pages, ...players].forEach(({ reason }) => reason && console.error('홈 정보 조회 실패:', reason));
      if (match.value) setUpcoming(match.value.data || null);
      setIsUpcomingFailed(!match.value);
      setSummaries((prev) =>
        Object.fromEntries(
          teams.map(({ teamId }, index) => {
            const page = pages[index].value?.data;
            const playerCount = players[index].value?.data.length;
            // 불러오지 못한 값은 이전 값을 그대로 씁니다.
            return [
              teamId,
              {
                ...prev[teamId],
                ...(page && { count: page.totalCount, latest: page.content[0] }),
                ...(playerCount !== undefined && { playerCount }),
              },
            ];
          })
        )
      );
    };
    fetchMatches();

    return () => {
      ignore = true;
    };
  }, [api, teams]);

  const handleCreateTeam = async (name) => {
    try {
      await api.createTeam(name);
      toast.success(`'${name}' 팀이 생성되었습니다.`);
      setIsAddOpen(false);
      fetchTeams();
      return '';
    } catch (err) {
      return err.response?.data?.message || '팀 생성에 실패했습니다.';
    }
  };

  const canAddTeam = teams !== null && !isFailed && teams.length < MAX_TEAMS;
  const hasNoTeam = teams?.length === 0 && !isFailed;
  const latest = findLatestFormation(teams ?? [], summaries);
  const hasNoMatchInfo = teams === null || (teams.length > 0 && upcoming === undefined);

  return (
    <div className="px-4.5 pb-6">
      {hasNoMatchInfo ? (
        <UpcomingMatchSkeleton isStill={isUpcomingFailed} />
      ) : teams.length > 0 && (
        <section>
          <h2 className="mt-3 mb-3 text-title font-bold text-ink">다가오는 경기</h2>
          {upcoming ? (
            <UpcomingMatchCard
              formation={upcoming}
              team={{ teamId: upcoming.teamId, name: upcoming.teamName }}
            />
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
          <h2 className="mt-5 mb-1 min-h-9 flex items-center text-title font-bold text-ink">내 팀</h2>

          {isFailed && <LoadError message="팀 목록을 불러오지 못했어요" onRetry={handleRetry} className="py-2" />}

          {teams === null ? (
            [1, 2].map((key) => (
              <div key={key} className="py-3 flex items-center gap-3">
                <ShimmerBox className="w-11 h-11 rounded-control" />
                <div className="grow">
                  <ShimmerLine className="h-5" barClassName="w-[45%] h-3" />
                  <ShimmerLine className="mt-0.5 h-4.25" barClassName="w-[30%] h-2.5" />
                </div>
              </div>
            ))
          ) : (
            teams.map((team) => (
              <Link
                key={team.teamId}
                to={`/teams/${team.teamId}`}
                state={{ team }}
                className="py-3 flex items-center gap-3 transition duration-150 active:opacity-70"
              >
                <TeamBadge />
                <div className="grow min-w-0">
                  <p className="text-body font-semibold text-ink truncate">{team.name}</p>
                  <TeamSummary summary={summaries[team.teamId]} />
                </div>
              </Link>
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
    </div>
  );
};

export default HomePage;
