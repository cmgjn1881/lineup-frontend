// src/utils/loginRequest.js
// 카카오와 구글 로그인이 함께 쓰는 부분입니다. 로그인 화면으로 이동했다가 public/{provider}-redirect.html로 돌아오고,
// 그 페이지가 localStorage의 '{provider}-result'에 남긴 결과를 앱에서 꺼냅니다.

// 사용자에게 그대로 보여줄 수 있는 로그인 실패 이유
export class LoginError extends Error {}

export const getRedirectUri = (provider) => `${window.location.origin}/${provider}-redirect.html`;

const createRandomString = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');

const getRequest = (provider) => JSON.parse(localStorage.getItem(`${provider}-request`) ?? 'null');

// 돌아온 응답이 이 브라우저에서 시작한 로그인의 것인지 확인하는 일회용 값을 만들어 저장합니다.
// purpose: 'login'(로그인) | 'link'(로그인한 계정에 연결)
export const createLoginRequest = (provider, purpose) => {
  const checks = { state: createRandomString(), nonce: createRandomString() };
  localStorage.setItem(`${provider}-request`, JSON.stringify({ ...checks, purpose }));
  return checks;
};

export const getLoginPurpose = (provider) => getRequest(provider)?.purpose ?? 'login';

export const createUnverifiedError = (label) => new LoginError(`${label} 로그인을 확인하지 못했어요. 다시 시도해 주세요.`);

// 돌아온 결과를 한 번만 꺼냅니다. 결과가 없으면 null이고, 취소했거나 확인할 수 없으면 LoginError를 던집니다.
export const takeLoginResult = (provider, label) => {
  const result = localStorage.getItem(`${provider}-result`);
  localStorage.removeItem(`${provider}-result`);
  const request = getRequest(provider);
  localStorage.removeItem(`${provider}-request`);
  if (!result) return null;

  const params = new URLSearchParams(result);
  const error = params.get('error');
  if (error === 'access_denied') throw new LoginError(`${label} 로그인을 취소했어요.`);
  if (error) throw new LoginError(params.get('error_description') || `${label} 인증 중 오류가 발생했습니다.`);
  if (!request || params.get('state') !== request.state) throw createUnverifiedError(label);
  return { params, nonce: request.nonce };
};
