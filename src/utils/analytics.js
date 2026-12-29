// 방문자와 화면 조회 통계(Firebase Analytics)
import { matchPath } from 'react-router-dom';

// 개발 서버에서는 통계에 섞이지 않도록 보내지 않습니다.
const isEnabled = !import.meta.env.DEV && Boolean(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID);

// 팀과 포메이션 ID가 통계에 남지 않도록 실제 주소 대신 path를 보냅니다.
// 여기에 없는 화면(로그인 콜백 등)은 기록하지 않습니다.
const SCREENS = [
  { path: '/', title: '시작하기' },
  { path: '/teams', title: '홈' },
  { path: '/teams/:teamId', title: '팀' },
  { path: '/teams/:teamId/players', title: '선수 관리' },
  { path: '/teams/:teamId/formation', title: '새 포메이션' },
  { path: '/teams/:teamId/formation/:formationId', title: '저장된 포메이션' },
  { path: '/notices', title: '알림' },
  { path: '/profile', title: '내 정보' },
  { path: '/profile/merge', title: '계정 통합' },
];

export const trackPageView = async (pathname) => {
  const screen = isEnabled && SCREENS.find(({ path }) => matchPath(path, pathname));
  if (!screen) return;
  try {
    const { sendPageView } = await import('./firebaseAnalytics');
    await sendPageView(screen);
  } catch {
    // 광고 차단기 등으로 통계를 보내지 못해도 앱은 그대로 동작해야 합니다.
  }
};
