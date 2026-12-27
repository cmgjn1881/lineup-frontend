// src/components/TeamRoute.jsx

import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTeam } from '../hooks/useTeam';
import Button from './common/Button';

// 팀 정보가 준비된 뒤에 하위 페이지를 렌더링하고, 그전에는 fallback을 보여줍니다. children은 (team, teamId)를 받는 함수입니다.
const TeamRoute = ({ fallback, children }) => {
  const { teamId } = useParams();
  const navigate = useNavigate();
  const { team, loading, error } = useTeam(teamId);

  if (loading) return fallback;

  if (!team) {
    return (
      <div className="p-4 mt-8 text-center">
        <p className="text-ink-2">{error}</p>
        <Button
          variant="secondary"
          onClick={() => navigate('/teams', { replace: true })}
          className="mt-4 mx-auto"
        >
          팀 목록으로 이동
        </Button>
      </div>
    );
  }

  return children(team, teamId);
};

export default TeamRoute;
