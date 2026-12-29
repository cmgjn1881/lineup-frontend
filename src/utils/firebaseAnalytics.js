// Firebase SDK는 크기가 커서 필요할 때 따로 받습니다. (analytics.js 참고)
import { initializeAnalytics, isSupported, logEvent, setDefaultEventParameters } from 'firebase/analytics';
import { app } from './firebaseApp';

// 화면 조회는 usePageTracking에서 직접 보내므로 자동 기록은 끕니다.
const analyticsPromise = isSupported().then((supported) =>
  supported ? initializeAnalytics(app, { config: { send_page_view: false } }) : null
);

// 로그인 직후에는 이전 주소(kakao-redirect.html 등)에 인가 코드가 들어 있으므로, 우리 사이트 안의 주소는 보내지 않습니다.
const getSafeReferrer = () =>
  document.referrer.startsWith(`${window.location.origin}/`) ? `${window.location.origin}/` : document.referrer;

export const sendPageView = async ({ path, title }) => {
  const page = {
    page_title: title,
    page_location: `${window.location.origin}${path}`,
    page_referrer: getSafeReferrer(),
  };
  // Analytics가 자동으로 보내는 이벤트에도 실제 주소 대신 이 값이 쓰입니다.
  setDefaultEventParameters(page);
  const analytics = await analyticsPromise;
  if (analytics) logEvent(analytics, 'page_view', page);
};
