import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import Mascot from '../Mascot';

const HomeIcon = ({ isActive }) => (
  <svg
    viewBox="0 0 24 24"
    fill={isActive ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinejoin="round"
    strokeLinecap="round"
    className="w-5.25 h-5.25"
    aria-hidden="true"
  >
    <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
  </svg>
);

const TABS = [
  { to: '/teams', label: '홈', renderIcon: (isActive) => <HomeIcon isActive={isActive} /> },
  {
    to: '/profile',
    label: '내 정보',
    renderIcon: (isActive) => <Mascot className={`w-5 ${isActive ? '' : 'opacity-40'}`} />,
  },
];

// 하단 메뉴. 표시할 화면은 App.jsx에서 정합니다.
const FooterNav = () => {
  const { pathname } = useLocation();

  return (
    <footer className="fixed bottom-0 left-0 w-full bg-canvas border-t border-line z-20 md:max-w-md md:left-1/2 md:-translate-x-1/2">
      <nav className="h-16 px-4.5 flex items-center gap-2">
        {TABS.map(({ to, label, renderIcon }) => {
          const isActive = pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              aria-current={isActive ? 'page' : undefined}
              className={`flex-1 h-11 rounded-full flex items-center justify-center gap-1.75 text-sm font-semibold transition-colors duration-150 ${
                isActive ? 'bg-surface-2 text-ink' : 'text-ink-3 hover:text-ink-2'
              }`}
            >
              {renderIcon(isActive)}
              {label}
            </Link>
          );
        })}
      </nav>
    </footer>
  );
};

export default FooterNav;
