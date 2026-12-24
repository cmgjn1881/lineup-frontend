// src/hooks/useTeam.js

import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useApiClient } from '../api/ApiClient';

// URL의 teamId에 해당하는 팀 정보를 제공합니다.
// 이전 화면에서 전달받은 팀 정보가 있으면 그대로 쓰고, 없으면(새 탭, 공유 링크 등) 팀 목록에서 찾습니다.
export const useTeam = (teamId) => {
  const api = useApiClient();
  const location = useLocation();
  const [result, setResult] = useState({ teamId: null, team: null, error: '' });

  const passedTeam = location.state?.team;
  const stateTeam = String(passedTeam?.teamId) === teamId ? passedTeam : null;
  const needsFetch = !stateTeam;

  useEffect(() => {
    if (!needsFetch) return;

    let ignore = false;
    const fetchTeam = async () => {
      try {
        const res = await api.getTeams();
        const team = res.data.find((t) => String(t.teamId) === teamId) || null;
        if (!ignore) setResult({ teamId, team, error: team ? '' : '팀을 찾을 수 없습니다.' });
      } catch (err) {
        console.error('팀 정보 조회 실패:', err);
        if (!ignore) setResult({ teamId, team: null, error: '팀 정보를 불러오지 못했습니다.' });
      }
    };
    fetchTeam();

    return () => {
      ignore = true;
    };
  }, [api, teamId, needsFetch]);

  if (stateTeam) return { team: stateTeam, loading: false, error: '' };
  if (result.teamId !== teamId) return { team: null, loading: true, error: '' };
  return { team: result.team, loading: false, error: result.error };
};
