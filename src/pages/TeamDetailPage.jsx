// src/pages/TeamDetailPage.jsx

import React from 'react';
import { Link } from 'react-router-dom';
import playermanagement from '../assets/playermanagementIcon.svg';
import formationmanagement from '../assets/formationmanagementIcon.svg';

const TeamDetailPage = ({ team, teamId }) => {
  return (
    <div className="px-4.5 py-4 h-full flex flex-col">
      {' '}
      {/* pb-16은 App.jsx의 main에서 처리되므로 여기서는 필요 없습니다. */}
      <h2 className="text-headline font-bold mt-4 mb-2 text-ink text-center">{team.name}</h2>
      <div className="grow flex flex-col justify-start pt-5">
        <div className="grid grid-cols-1 gap-3">
          {/* 1. 팀 선수 관리 버튼 */}
          <Link
            to={`/teams/${teamId}/players`}
            state={{ team: team }} // 팀 정보를 state로 전달
            className="p-6 bg-surface-1 rounded-card hover:bg-surface-2 active:scale-99 transition duration-150 flex flex-col items-center text-center"
          >
            <img src={playermanagement} alt="팀 선수 관리" className="w-10 h-10 mb-3" />
            <h3 className="text-title font-semibold text-ink">팀 선수 관리</h3>
            <p className="mt-1 text-label text-ink-2">선수를 추가, 수정, 삭제합니다.</p>
          </Link>

          {/* 2. 포메이션 관리 버튼 */}
          <Link
            to={`/teams/${teamId}/formation`}
            state={{ team: team }} // 팀 정보를 state로 전달
            className="p-6 bg-surface-1 rounded-card hover:bg-surface-2 active:scale-99 transition duration-150 flex flex-col items-center text-center"
          >
            <img src={formationmanagement} alt="포메이션 관리" className="w-10 h-10 mb-3" />
            <h3 className="text-title font-semibold text-ink">포메이션 관리</h3>
            <p className="mt-1 text-label text-ink-2">전술 및 기본 포메이션을 설정합니다.</p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default TeamDetailPage;
