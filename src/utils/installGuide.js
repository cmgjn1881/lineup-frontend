// src/utils/installGuide.js

export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.wiseduck.squadbuilder';

const ANDROID_APP_REFERRER = 'android-app://com.wiseduck.squadbuilder';
const DISMISS_KEY = 'installGuideDismissedUntil';
const IOS_DISMISS_DAYS = 7;

const IN_APP_PATTERN = /KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|NAVER\(inapp|DaumApps|\bLine\//i;

const isInstalledApp = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

// 카카오톡, 인스타그램 등 앱 안의 브라우저인지 확인합니다.
export const isInAppBrowser = () => IN_APP_PATTERN.test(navigator.userAgent);

// 표시할 안내 종류를 반환합니다. 안내가 필요 없는 환경(PC, 설치된 앱 등)이면 null입니다.
// 'android' | 'ios-safari' | 'ios-browser' | 'ios-kakao' | 'ios-inapp'
export const getInstallGuideType = () => {
  if (isInstalledApp()) return null;

  const ua = navigator.userAgent;

  if (/Android/i.test(ua)) {
    // 우리 Android 앱이 이 페이지를 연 경우에는 앱 안내를 띄우지 않습니다.
    const isUnknownWebView = /; wv\)/.test(ua) && !IN_APP_PATTERN.test(ua);
    if (isUnknownWebView || document.referrer.startsWith(ANDROID_APP_REFERRER)) return null;
    return 'android';
  }

  // iPadOS는 Mac으로 표시되므로 터치 지원 여부로 구분합니다.
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (!isIOS) return null;

  if (/KAKAOTALK/i.test(ua)) return 'ios-kakao';
  if (IN_APP_PATTERN.test(ua) || !/Safari\//.test(ua)) return 'ios-inapp';
  if (/CriOS|FxiOS|EdgiOS|Whale/.test(ua)) return 'ios-browser';
  return 'ios-safari';
};

// 카카오톡 인앱 브라우저에서 현재 페이지를 기기의 기본 브라우저로 엽니다.
export const getKakaoExternalUrl = () =>
  `kakaotalk://web/openExternal?url=${encodeURIComponent(window.location.href)}`;

export const isInstallGuideDismissed = () => {
  // 개발 서버에서는 테스트하기 쉽도록 닫은 기록을 무시하고 항상 안내합니다.
  if (import.meta.env.DEV) return false;

  try {
    const until = localStorage.getItem(DISMISS_KEY);
    return until === 'forever' || Number(until) > Date.now();
  } catch {
    return false;
  }
};

// Android의 '웹에서 보기'는 계속 기억하고, iOS는 7일 뒤 다시 안내합니다.
export const dismissInstallGuide = (type) => {
  const until = type === 'android' ? 'forever' : String(Date.now() + IOS_DISMISS_DAYS * 24 * 60 * 60 * 1000);
  try {
    localStorage.setItem(DISMISS_KEY, until);
  } catch {
    // 저장소를 쓸 수 없는 환경에서는 이번에만 닫습니다.
  }
};
