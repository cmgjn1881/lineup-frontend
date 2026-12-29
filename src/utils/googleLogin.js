// src/utils/googleLogin.js

import toast from 'react-hot-toast';
import { isInAppBrowser } from './installGuide';
import { createLoginRequest, createUnverifiedError, getRedirectUri, takeLoginResult } from './loginRequest';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const PROVIDER = 'google';
const LABEL = '구글';
const RECONSENT_KEY = 'googleReconsent';

// 탈퇴해도 구글 쪽 연결은 남아 동의 없이 바로 재가입되므로, 탈퇴 후 첫 로그인에서는 동의 화면을 다시 요청합니다.
export const requireGoogleConsent = () => localStorage.setItem(RECONSENT_KEY, 'true');
const clearGoogleConsent = () => localStorage.removeItem(RECONSENT_KEY);

const readNonce = (idToken) => {
  try {
    const payload = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).nonce;
  } catch {
    return null;
  }
};

// purpose: 'login' | 'link'
const start = (purpose = 'login') => {
  // 구글은 카카오톡 같은 앱 안의 브라우저에서 로그인하는 것을 막습니다.
  if (isInAppBrowser()) {
    toast.error('앱 안에서는 구글 로그인을 할 수 없어요. Safari나 Chrome에서 열어 주세요.');
    return;
  }

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: getRedirectUri(PROVIDER),
    response_type: 'id_token',
    scope: 'openid email profile',
    prompt: localStorage.getItem(RECONSENT_KEY) ? 'select_account consent' : 'select_account',
    ...createLoginRequest(PROVIDER, purpose),
  });
  window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
};

// 돌아온 구글 ID 토큰을 확인해 돌려줍니다. 돌아온 결과가 없으면 null입니다.
const getToken = async () => {
  const result = takeLoginResult(PROVIDER, LABEL);
  if (!result) return null;

  const idToken = result.params.get('id_token');
  if (!idToken || readNonce(idToken) !== result.nonce) throw createUnverifiedError(LABEL);
  return idToken;
};

export const googleLogin = {
  label: LABEL,
  isAvailable: !!CLIENT_ID, // 환경 변수가 없는 배포에서는 구글 오류 화면으로 보내지 않도록 버튼을 숨깁니다.
  start,
  getToken,
  onSuccess: clearGoogleConsent,
};
