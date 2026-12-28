// src/api/tokenRefresh.js

import axios from 'axios';

const LOCK_TIMEOUT_MS = 60 * 1000;

// 로그인 정보는 모든 탭이 함께 쓰고 재발급 토큰은 한 번만 쓸 수 있으므로, 여러 탭이 동시에 재발급하지 않게 차례로 실행합니다.
// 앞선 탭이 멈춰도 계속 기다리지는 않습니다. (구형 브라우저에서는 바로 실행)
const runOneTabAtATime = (task) =>
  navigator.locks
    ? navigator.locks.request('token-refresh', { signal: AbortSignal.timeout?.(LOCK_TIMEOUT_MS) }, task)
    : task();

// client의 요청이 401로 끝나면 토큰을 재발급받아 다시 요청합니다.
// saveTokens: 새로 받은 토큰을 저장하는 함수, onExpired: 세션이 만료되면 부르는 함수
export const addTokenRefresh = (client, { refreshUrl, saveTokens, onExpired }) => {
  // 새 Access Token을 돌려줍니다. 기다리는 동안 다른 탭이 재발급했으면 그 토큰을 씁니다.
  const getNewAccessToken = async (usedAuthorization) => {
    const storedToken = localStorage.getItem('accessToken');
    if (storedToken && usedAuthorization !== `Bearer ${storedToken}`) return storedToken;

    const { data } = await axios.post(refreshUrl, { refreshToken: localStorage.getItem('refreshToken') });
    saveTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  };

  const refresh = async (usedAuthorization) => {
    try {
      return await runOneTabAtATime(() => getNewAccessToken(usedAuthorization));
    } catch (error) {
      // 서버가 토큰을 거부했을 때(401)만 로그아웃합니다. 서버 오류나 네트워크 끊김이면 로그인을 유지하고 다음 요청에서 다시 시도합니다.
      if (error.response?.status === 401) onExpired();
      throw error;
    }
  };

  // 여러 요청이 한꺼번에 만료돼도 재발급은 한 번만 하고, 나머지는 같은 결과를 기다립니다.
  let refreshing = null;

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const { config, response } = error;
      if (response?.status !== 401 || config._retry) throw error;
      config._retry = true;

      if (!localStorage.getItem('refreshToken')) {
        onExpired();
        throw error;
      }

      refreshing ??= refresh(config.headers.Authorization).finally(() => {
        refreshing = null;
      });
      config.headers.Authorization = `Bearer ${await refreshing}`;
      return client(config);
    }
  );
};
