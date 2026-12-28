// src/utils/googleLogin.js

import { createLoginRequest, createUnverifiedError, getRedirectUri, takeLoginResult } from './loginRequest';

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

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

const start = () => {
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: getRedirectUri(PROVIDER),
    response_type: 'id_token',
    scope: 'openid email profile',
    prompt: localStorage.getItem(RECONSENT_KEY) ? 'select_account consent' : 'select_account',
    ...createLoginRequest(PROVIDER),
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

export const googleLogin = { label: LABEL, start, getToken, onLogin: clearGoogleConsent };
