import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import BrandLogo from '../BrandLogo';
import Shirt from '../Shirt';
import { useAuth } from '../../context/useAuth';
import { useHeaderActions } from '../../context/HeaderActionsContext.jsx';

const Logo = () => (
  <div className="pl-3 flex items-center gap-1.5 text-[17px] font-extrabold tracking-tight text-ink">
    <Shirt className="w-5 h-5" />
    squad
  </div>
);

const Header = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { actions, title } = useHeaderActions();

  const isHome = pathname === '/teams';
  const isProfilePage = pathname === '/profile';

  const handleBack = () => {
    // 새 탭에서 바로 연 화면은 돌아갈 기록이 없으므로 한 단계 위 화면으로 갑니다.
    if (window.history.state?.idx > 0) {
      navigate(-1);
      return;
    }
    const teamPath = pathname.match(/^(\/teams\/[^/]+)\//)?.[1];
    navigate(teamPath || '/teams');
  };

  return (
    <header className="bg-canvas fixed top-0 left-0 w-full md:max-w-md md:left-1/2 md:-translate-x-1/2 z-10 h-14">
      {/* 양옆 칸의 너비를 같게 두어 가운데 제목이 밀리지 않게 합니다. */}
      <div className="h-full px-1.5 grid grid-cols-[1fr_auto_1fr] items-center">
        <div>
          {isHome && (isAuthenticated ? <Logo /> : <BrandLogo className="pl-3 whitespace-nowrap" />)}
          {isProfilePage && <h1 className="pl-3 text-[17px] font-bold tracking-tight text-ink">내 정보</h1>}
          {!isHome && !isProfilePage && (
            <button onClick={handleBack} className="w-11 h-11 grid place-items-center text-ink" aria-label="뒤로 가기">
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}
        </div>
        <div className="max-w-[calc(100vw-6.5rem)] md:max-w-[21.5rem] text-center text-title leading-tight font-semibold text-ink">{title}</div>
        <div className="flex justify-end">{actions}</div>
      </div>
    </header>
  );
};

export default Header;
