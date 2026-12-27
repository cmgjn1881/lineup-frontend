// src/App.jsx

import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { createHashRouter, RouterProvider, Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/useAuth';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import TeamDetailPage from './pages/TeamDetailPage';
import PlayerListPage from './pages/PlayerListPage';
import NoticePage from './pages/NoticePage';
import ProfilePage from './pages/ProfilePage';
import GuestHome from './components/GuestHome';
import FormationSkeleton from './components/FormationSkeleton';
import PlayerListSkeleton from './components/PlayerListSkeleton';
import TeamDetailSkeleton from './components/TeamDetailSkeleton';
import TeamRoute from './components/TeamRoute';
import ScrollToTop from './components/ScrollToTop';
import KakaoCallback from './pages/KakaoCallback';
import Header from './components/common/Header';
import HeaderActionsProvider from './context/HeaderActionsContext.jsx';
import FooterNav from './components/common/FooterNav';
import { loadFormationPage, preloadFormationPage } from './utils/loadFormationPage';
import { loadFonts } from './utils/loadFonts';

// 로그인 화면에서는 필요 없으므로 별도 파일로 분리합니다.
const FormationPage = lazy(loadFormationPage);

const ProtectedRoute = ({ children }) => {
  const auth = useAuth();

  useEffect(() => {
    if (!auth.isAuthenticated) return;
    preloadFormationPage();
  }, [auth.isAuthenticated]);

  if (!auth.isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
};

// 로그인하지 않아도 둘러볼 수 있는 화면. 보던 중에 로그아웃되거나 세션이 만료되면 첫 화면으로 보냅니다.
const GuestRoute = ({ guest, children }) => {
  const { isAuthenticated } = useAuth();
  const [wasAuthenticated] = useState(isAuthenticated);

  if (isAuthenticated) return <ProtectedRoute>{children}</ProtectedRoute>;
  return wasAuthenticated ? <Navigate to="/" replace /> : guest;
};

const TeamDetailWrapper = () => (
  <TeamRoute fallback={<TeamDetailSkeleton />}>
    {(team, teamId) => <TeamDetailPage team={team} teamId={teamId} />}
  </TeamRoute>
);

const PlayerListWrapper = () => (
  <TeamRoute fallback={<PlayerListSkeleton />}>{(_team, teamId) => <PlayerListPage teamId={teamId} />}</TeamRoute>
);

const FormationWrapper = () => (
  <Suspense fallback={<FormationSkeleton />}>
    <TeamRoute fallback={<FormationSkeleton />}>
      {(team, teamId) => <FormationPage team={team} teamId={teamId} />}
    </TeamRoute>
  </Suspense>
);

const AuthRedirect = () => {
  const auth = useAuth();
  return auth.isAuthenticated ? <Navigate to="/teams" replace /> : <LoginPage />;
};

const AppContent = () => {
  const location = useLocation();
  const isFormationPage = location.pathname.includes('/formation');
  const isLoginPage = location.pathname === '/';
  const hasHeader = !isLoginPage && !location.pathname.startsWith('/kakao/');
  const hasFooter = /^\/(teams|profile)\/?$/.test(location.pathname); // 하단 메뉴는 홈과 내 정보에만 있습니다.
  const mainRef = useRef(null);

  useEffect(loadFonts, []);

  return (
    // 💡 [핵심 수정] AppContent의 구조를 변경하여 fixed 헤더/푸터와 main 콘텐츠를 분리합니다.
    // Flexbox 레이아웃 대신, fixed 헤더/푸터와 padding으로 공간을 확보하는 표준 방식으로 변경합니다.
    // 첫 화면의 설치 안내는 이전 디자인을 유지하므로, 새 글꼴은 LoginPage 안에서 따로 적용합니다.
    <div className={isLoginPage ? '' : 'font-app tracking-[-0.01em] text-ink'}>
      {hasHeader && <Header />}
      {/* 💡 [최종 수정] main 태그를 absolute 포지셔닝으로 변경하여 헤더/푸터 사이의 공간을 정확히 차지하도록 합니다. */}
      {/* h-full과 padding을 함께 사용하던 문제를 근본적으로 해결합니다. */}
      <main
        className={`w-full md:max-w-md md:mx-auto bg-black absolute inset-x-0 overflow-y-auto ${
          // 💡 [핵심 수정] 포메이션 페이지에서 '당겨서 새로고침' 방지
          isFormationPage ? 'overscroll-y-contain' : ''
        } ${hasHeader ? 'top-14' : 'top-0'} ${hasFooter ? 'bottom-16' : 'bottom-0'}`}
        ref={mainRef}
      >
        <ScrollToTop targetRef={mainRef} />
        <Outlet />
      </main>
      {hasFooter && <FooterNav />}
    </div>
  );
};

const router = createHashRouter([
  {
    path: '/',
    element: <AppContent />,
    children: [
      // 1. 인증이 필요 없는 공용 라우트
      {
        index: true, // '/' 경로에 해당
        element: <AuthRedirect />,
      },
      {
        path: 'kakao/callback',
        element: <KakaoCallback />,
      },
      // 2. 인증이 필요한 보호된 라우트 (각각 ProtectedRoute로 감싸줍니다)
      {
        path: 'teams',
        element: (
          <GuestRoute guest={<GuestHome />}>
            <HomePage />
          </GuestRoute>
        ),
      },
      {
        path: 'teams/:teamId',
        element: (
          <ProtectedRoute>
            <TeamDetailWrapper />
          </ProtectedRoute>
        ),
      },
      {
        path: 'teams/:teamId/players',
        element: (
          <ProtectedRoute>
            <PlayerListWrapper />
          </ProtectedRoute>
        ),
      },
      {
        // formationId가 있으면 저장된 포메이션을 열고, 없으면 새로 만듭니다.
        path: 'teams/:teamId/formation/:formationId?',
        element: (
          <ProtectedRoute>
            <FormationWrapper />
          </ProtectedRoute>
        ),
      },
      {
        path: 'notices',
        element: (
          <ProtectedRoute>
            <NoticePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile',
        element: (
          <GuestRoute guest={<ProfilePage />}>
            <ProfilePage />
          </GuestRoute>
        ),
      },
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);

const App = () => (
  // 💡 [최종 수정] h-dvh 대신 h-full을 사용하여 부모(#root)의 높이를 100% 채웁니다.
  <div className="h-full" style={{ fontFamily: 'Inter, sans-serif' }}>
    {/* AuthProvider는 레이아웃 안에서 라우터만 감싸서 인증 상태를 관리합니다. */}
    {/* AuthProvider가 로딩 중일 때는 RouterProvider가 렌더링되지 않습니다. */}
    <AuthProvider>
      {/* 💡 [추가] react-hot-toast의 Toaster 컴포넌트 */}
      {/* 앱 전체에서 토스트 알림을 띄울 수 있도록 최상단에 위치시킵니다. */}
      <Toaster
        position="top-center"
        reverseOrder={false}
        toastOptions={{
          style: {
            background: 'var(--color-surface-3)',
            color: 'var(--color-ink)',
            fontFamily: 'var(--font-app)',
            fontSize: '14px',
            wordBreak: 'keep-all',
          },
        }}
      />
      <HeaderActionsProvider>
        <RouterProvider router={router} />
      </HeaderActionsProvider>
    </AuthProvider>
  </div>
);

export default App;
