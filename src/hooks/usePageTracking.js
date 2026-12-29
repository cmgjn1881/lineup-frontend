import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView } from '../utils/analytics';

const SETTLE_MS = 300;

// 화면을 옮길 때마다 조회를 기록합니다. 로그인한 사용자가 '/'에서 홈으로 넘어가는 것처럼 바로 지나가는 화면은 세지 않습니다.
export const usePageTracking = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const timer = setTimeout(() => trackPageView(pathname), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [pathname]);
};
