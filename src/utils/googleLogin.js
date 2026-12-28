// src/utils/googleLogin.js
// 구글 로그인 화면으로 이동했다가 public/google-redirect.html로 ID 토큰을 받아 돌아옵니다.

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// google-redirect.html도 RESULT_KEY와 같은 이름을 사용합니다.
const RESULT_KEY = 'google-result';
const REQUEST_KEY = 'google-request';
const RECONSENT_KEY = 'googleReconsent';

// 탈퇴해도 구글 쪽 연결은 남아 동의 없이 바로 재가입되므로, 탈퇴 후 첫 로그인에서는 동의 화면을 다시 요청합니다.
export const requireGoogleConsent = () => localStorage.setItem(RECONSENT_KEY, 'true');
export const clearGoogleConsent = () => localStorage.removeItem(RECONSENT_KEY);

const takeItem = (key) => {
  const value = localStorage.getItem(key);
  localStorage.removeItem(key);
  return value;
};

const readNonce = (idToken) => {
  try {
    const payload = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).nonce;
  } catch {
    return null;
  }
};

export const startGoogleLogin = () => {
  // 돌아온 응답이 이 브라우저에서 시작한 로그인의 것인지 확인하는 일회용 값입니다.
  const [state, nonce] = Array.from({ length: 2 }, () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')
  );
  localStorage.setItem(REQUEST_KEY, JSON.stringify({ state, nonce }));

  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: `${window.location.origin}/google-redirect.html`,
    response_type: 'id_token',
    scope: 'openid email profile',
    prompt: localStorage.getItem(RECONSENT_KEY) ? 'select_account consent' : 'select_account',
    state,
    nonce,
  });
  window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
};

// 돌아온 결과를 한 번만 꺼냅니다. 결과가 없으면 null, 문제가 있으면 { error }를 반환합니다.
export const takeGoogleResult = () => {
  const result = takeItem(RESULT_KEY);
  const request = JSON.parse(takeItem(REQUEST_KEY) ?? 'null');
  if (!result) return null;

  const params = new URLSearchParams(result);
  if (params.get('error') === 'access_denied') return { error: '구글 로그인을 취소했어요.' };

  const idToken = params.get('id_token');
  const isValid =
    idToken && request && params.get('state') === request.state && readNonce(idToken) === request.nonce;
  return isValid ? { idToken } : { error: '구글 로그인을 확인하지 못했어요. 다시 시도해 주세요.' };
};
