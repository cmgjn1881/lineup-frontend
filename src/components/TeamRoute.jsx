// src/components/TeamRoute.jsx

import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTeam } from '../hooks/useTeam';
import LoadingOverlay from './common/LoadingOverlay';

// 팀 정보가 준비된 뒤에 하위 페이지를 렌더링합니다. children은 (team, teamId)를 받는 함수입니다.
const TeamRoute = ({ children }) => {
  const { teamId } = useParams();
  const navigate = useNavigate();
  const { team, loading, error } = useTeam(teamId);

  if (loading) {
    return <LoadingOverlay isActive mainText="팀 정보 로딩 중..." subText="잠시만 기다려주세요." />;
  }

  if (!team) {
    return (
      <div className="p-4 mt-8 text-center">
        <p className="text-red-500">{error}</p>
        <button
          onClick={() => navigate('/teams', { replace: true })}
          className="mt-4 py-2 px-4 border border-[#6B6B6B] bg-[#0D1117] text-white rounded-lg hover:bg-gray-700"
        >
          팀 목록으로 이동
        </button>
      </div>
    );
  }

  return children(team, teamId);
};

export default TeamRoute;
