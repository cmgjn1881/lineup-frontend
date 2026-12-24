import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useHeaderActions } from '../../context/HeaderActionsContext.jsx';

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { actions } = useHeaderActions();

  const handleBack = () => {
    navigate(-1);
  };

  let pageTitle = '팀 관리';
  const isProfilePage = location.pathname === '/profile'; // 제목을 왼쪽에 크게 표시합니다.
  const showBackButton = location.pathname !== '/teams' && !isProfilePage;

  if (location.pathname.startsWith('/teams')) {
    if (location.pathname === '/teams') {
      pageTitle = '팀 목록';
    } else if (location.pathname.includes('/players')) {
      pageTitle = '선수 관리';
    } else if (location.pathname.includes('/formation')) {
      pageTitle = '포메이션 관리';
    } else {
      pageTitle = '팀 상세 정보';
    }
  } else if (isProfilePage) {
    pageTitle = '내 정보';
  }

  return (
    <header className="bg-canvas fixed top-0 left-0 w-full md:max-w-md md:left-1/2 md:-translate-x-1/2 z-10 h-14">
      {/* 양옆 칸의 너비를 같게 두어 가운데 제목이 밀리지 않게 합니다. */}
      <div className="h-full px-1.5 grid grid-cols-[1fr_auto_1fr] items-center">
        <div>
          {isProfilePage && <h1 className="pl-3 text-[17px] font-bold tracking-tight text-ink">{pageTitle}</h1>}
          {showBackButton && (
            <button onClick={handleBack} className="w-11 h-11 grid place-items-center text-ink" aria-label="뒤로 가기">
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}
        </div>
        <div className="text-title font-semibold text-ink">{!isProfilePage && pageTitle}</div>
        <div className="flex justify-end">{actions}</div>
      </div>
    </header>
  );
};

export default Header;
