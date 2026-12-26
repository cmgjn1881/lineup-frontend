// Firebase SDK는 크기가 커서 필요할 때 따로 받습니다. (notices.js 참고)
import { initializeApp } from 'firebase/app';
import { fetchAndActivate, getRemoteConfig, getValue } from 'firebase/remote-config';

const FETCH_INTERVAL_MS = 60 * 60 * 1000; // 콘솔에서 게시한 값은 늦어도 1시간 뒤에 반영됩니다.
const FETCH_TIMEOUT_MS = 10 * 1000;

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

const remoteConfig = getRemoteConfig(app);
remoteConfig.settings = { minimumFetchIntervalMillis: FETCH_INTERVAL_MS, fetchTimeoutMillis: FETCH_TIMEOUT_MS };

// Remote Config의 문자열 값을 돌려줍니다. 콘솔에 없는 키면 빈 문자열입니다.
export const fetchConfigValue = async (key) => {
  try {
    await fetchAndActivate(remoteConfig);
  } catch (error) {
    // 오프라인 등으로 새로 받지 못하면 이전에 받아 둔 값을 씁니다.
    if (getValue(remoteConfig, key).getSource() !== 'remote') throw error;
  }
  return getValue(remoteConfig, key).asString();
};
