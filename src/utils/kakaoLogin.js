// src/utils/kakaoLogin.js

import axios from 'axios';
import { LoginError, createLoginRequest, getRedirectUri, takeLoginResult } from './loginRequest';

const PROVIDER = 'kakao';
const LABEL = '카카오';
const CLIENT_ID = import.meta.env.VITE_KAKAO_CLIENT_ID;

// purpose: 'login' | 'link'
const start = (purpose = 'login') => {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: getRedirectUri(PROVIDER),
    scope: 'profile_nickname,account_email',
    state: createLoginRequest(PROVIDER, purpose).state,
  });
  // 연결은 되돌릴 수 없으므로, 브라우저에 로그인된 계정으로 바로 넘어가지 않고 계정을 확인하게 합니다.
  if (purpose === 'link') params.set('prompt', 'select_account');
  window.location.href = `https://kauth.kakao.com/oauth/authorize?${params}`;
};

// 돌아온 인가 코드를 카카오 액세스 토큰으로 바꿉니다. 돌아온 결과가 없으면 null입니다.
const getToken = async () => {
  const result = takeLoginResult(PROVIDER, LABEL);
  if (!result) return null;

  const { data } = await axios.post(
    'https://kauth.kakao.com/oauth/token',
    new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: CLIENT_ID,
      redirect_uri: getRedirectUri(PROVIDER),
      code: result.params.get('code'),
    }),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' } }
  );
  if (!data.access_token) throw new LoginError('카카오 액세스 토큰 발급에 실패했습니다.');
  return data.access_token;
};

export const kakaoLogin = { label: LABEL, isAvailable: true, start, getToken };
