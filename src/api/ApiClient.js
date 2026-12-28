// src/api/ApiClient.js

import axios from 'axios';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContextDefinition';

export const API_BASE_URL = `${import.meta.env.VITE_API_BASE_URL}/api`;
export const FORMATION_PAGE_SIZE = 20; // 팀당 라인업이 최대 100개라 요청은 5번 이내입니다. (서버 허용: 1~50)

// 로그인 정보는 모든 탭이 함께 쓰고 재발급 토큰은 한 번만 쓸 수 있으므로, 여러 탭이 동시에 재발급하지 않게 차례로 실행합니다.
// 앞선 탭이 멈춰도 계속 기다리지는 않습니다. (구형 브라우저에서는 바로 실행)
const LOCK_TIMEOUT_MS = 60 * 1000;
const runOneTabAtATime = (task) =>
  navigator.locks
    ? navigator.locks.request('token-refresh', { signal: AbortSignal.timeout?.(LOCK_TIMEOUT_MS) }, task)
    : task();

export class ApiClient {
  // refreshTokens: 새로 받은 토큰을 저장하는 함수, logout: 세션이 만료되면 부르는 함수
  constructor(refreshTokens, logout) {
    this.refreshTokens = refreshTokens;
    this.logout = logout;

    // 여러 요청이 한꺼번에 만료돼도 재발급은 한 번만 하고, 나머지는 여기서 기다립니다.
    this.isRefreshing = false;
    this.failedQueue = [];

    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: { 'Content-Type': 'application/json' },
    });

    // 모든 요청에 Access Token을 붙입니다.
    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // 401로 응답하면 토큰을 재발급받아 다시 요청합니다.
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const processFailedQueue = (error, token = null) => {
          this.failedQueue.forEach((prom) => {
            if (error) {
              prom.reject(error);
            } else {
              prom.resolve(token);
            }
          });
          this.failedQueue = [];
        };

        const addFailedRequest = (originalRequest) => {
          return new Promise((resolve, reject) => {
            this.failedQueue.push({ resolve, reject, originalRequest });
          });
        };

        const originalRequest = error.config;

        if (error.response && error.response.status === 401 && !originalRequest._retry) {
          if (this.isRefreshing) {
            const newAccessToken = await addFailedRequest(originalRequest);
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            return this.client(originalRequest);
          }

          originalRequest._retry = true;
          this.isRefreshing = true;

          const refreshToken = localStorage.getItem('refreshToken');

          if (refreshToken) {
            try {
              const newAccessToken = await runOneTabAtATime(() =>
                this.getNewAccessToken(originalRequest.headers.Authorization)
              );
              processFailedQueue(null, newAccessToken);
              originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

              return this.client(originalRequest);
            } catch (refreshError) {
              processFailedQueue(refreshError, null);
              // 서버가 토큰을 거부했을 때(401)만 로그아웃합니다. 서버 오류나 네트워크 끊김이면 로그인을 유지하고 다음 요청에서 다시 시도합니다.
              if (refreshError.response?.status === 401) this.logout('session_expired');
              return Promise.reject(refreshError);
            } finally {
              this.isRefreshing = false;
            }
          } else {
            // Refresh Token이 없으면 로그아웃 처리
            this.isRefreshing = false;
            this.logout('session_expired');
          }
        }

        return Promise.reject(error);
      }
    );
  }

  // 새 Access Token을 돌려줍니다. 기다리는 동안 다른 탭이 재발급했으면 그 토큰을 씁니다.
  getNewAccessToken = async (usedAuthorization) => {
    const storedToken = localStorage.getItem('accessToken');
    if (storedToken && usedAuthorization !== `Bearer ${storedToken}`) return storedToken;

    const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, {
      refreshToken: localStorage.getItem('refreshToken'),
    });
    this.refreshTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  };

  // API 엔드포인트 호출 메서드
  // 팀 관리 API
  createTeam = (name) => this.client.post('/teams', { name });
  getTeams = () => this.client.get('/teams', { params: { sort: 'createdAt' } });
  deleteTeam = (teamId) => this.client.delete(`/teams/${teamId}`);

  // 선수 관리 API
  getTeamPlayers = (teamId) => this.client.get(`/teams/${teamId}/players`);
  createPlayer = (teamId, playerData) => this.client.post(`/teams/${teamId}/players`, playerData);
  updatePlayer = (teamId, playerId, playerData) => this.client.put(`/teams/${teamId}/players/${playerId}`, playerData);
  // 한 명이라도 삭제할 수 없으면 서버는 아무도 삭제하지 않고 400으로 응답합니다.
  deletePlayers = (teamId, playerIds) =>
    this.client.delete(`/teams/${teamId}/players`, { params: { ids: playerIds.join(',') } });

  // 포메이션 관리 API
  saveTeamFormation = (formationData) => this.client.post(`/formation`, formationData);
  updateFormation = (formationId, formationData) => this.client.put(`/formation/${formationId}`, formationData);
  // 하나라도 삭제할 수 없으면 서버는 아무것도 삭제하지 않고 400으로 응답합니다.
  deleteFormations = (formationIds) => this.client.delete(`/formation`, { params: { ids: formationIds.join(',') } });
  // 최근에 만든 순서. 응답: { content, page, size, hasNext, totalCount }
  getFormationPage = (teamId, { page = 0, size = FORMATION_PAGE_SIZE } = {}) =>
    this.client.get(`/formation/page`, { params: { teamId, page, size, sort: 'createdAt' } });
  // 모든 팀에서 가장 가까운 경기 하나(teamId, teamName 포함). 없으면 204로 응답해 본문이 비어 있습니다.
  getUpcomingFormation = () => this.client.get(`/formation/upcoming`);
  getFormationDetail = (formationId) => this.client.get(`/formation/${formationId}`);

  // 계정 API
  withdraw = () => this.client.delete('/auth/withdraw', { data: {} });
  // 로그인 수단에서 받은 토큰을 보내 서비스 토큰을 받습니다. 카카오는 액세스 토큰, 구글은 ID 토큰입니다.
  socialLogin = (provider, token) =>
    this.client.post(
      `/auth/social-login`,
      provider === 'google' ? { provider, idToken: token } : { provider, accessToken: token },
      {
        // 남아 있던 만료된 토큰 때문에 401이 되지 않도록 비웁니다.
        headers: { Authorization: null },
      }
    );
}

// AuthProvider가 만든 하나의 ApiClient를 모든 화면이 함께 사용합니다.
export const useApiClient = () => useContext(AuthContext).api;
