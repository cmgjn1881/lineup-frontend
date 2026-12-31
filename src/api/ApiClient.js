// src/api/ApiClient.js

import axios from 'axios';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContextDefinition';
import { addTokenRefresh } from './tokenRefresh';

export const API_BASE_URL = `${import.meta.env.VITE_API_BASE_URL}/api`;
export const FORMATION_PAGE_SIZE = 20; // 팀당 라인업이 최대 100개라 요청은 5번 이내입니다. (서버 허용: 1~50)

// 카카오는 액세스 토큰, 구글은 ID 토큰을 보냅니다.
const toSocialLogin = (provider, token) =>
  provider === 'google' ? { provider, idToken: token } : { provider, accessToken: token };

export class ApiClient {
  // saveTokens: 새로 받은 토큰을 저장하는 함수, logout: 세션이 만료되면 부르는 함수
  constructor(saveTokens, logout) {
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

    addTokenRefresh(this.client, {
      refreshUrl: `${API_BASE_URL}/auth/refresh`,
      saveTokens,
      onExpired: () => logout('session_expired'),
    });
  }

  // API 엔드포인트 호출 메서드
  // 팀 관리 API
  createTeam = (name) => this.client.post('/teams', { name });
  getTeams = () => this.client.get('/teams', { params: { sort: 'createdAt' } });
  updateTeam = (teamId, newName) => this.client.put(`/teams/${teamId}`, { newName });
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
  // 최근에 만들거나 수정한 순서. 응답: { content, page, size, hasNext, totalCount }
  getFormationPage = (teamId, { page = 0, size = FORMATION_PAGE_SIZE } = {}) =>
    this.client.get(`/formation/page`, { params: { teamId, page, size, sort: 'updatedAt' } });
  // 모든 팀에서 가장 가까운 경기 하나(teamId, teamName 포함). 없으면 204로 응답해 본문이 비어 있습니다.
  getUpcomingFormation = () => this.client.get(`/formation/upcoming`);
  getFormationDetail = (formationId) => this.client.get(`/formation/${formationId}`);

  // 계정 API
  // 응답: { username, email, identities: [{ provider, email, linkedAt }] }
  getMyInfo = () => this.client.get('/auth/info');
  withdraw = () => this.client.delete('/auth/withdraw', { data: {} });
  // 로그인 수단에서 받은 토큰을 보내 서비스 토큰을 받습니다.
  socialLogin = (provider, token) =>
    this.client.post(
      `/auth/social-login`,
      toSocialLogin(provider, token),
      {
        // 남아 있던 만료된 토큰 때문에 401이 되지 않도록 비웁니다.
        headers: { Authorization: null },
      }
    );
  // 지금 계정에 다른 로그인 수단을 연결합니다. 그 수단으로 만든 계정에 팀이 있으면 409로 응답하고, 합치기로 이어갑니다.
  linkAccount = (provider, token) => this.client.post('/auth/link', toSocialLogin(provider, token));
  // 고르지 않은 팀은 선수, 라인업과 함께 삭제됩니다.
  mergeAccounts = (mergeToken, keepTeamIds) => this.client.post('/auth/link/merge', { mergeToken, keepTeamIds });
}

// AuthProvider가 만든 하나의 ApiClient를 모든 화면이 함께 사용합니다.
export const useApiClient = () => useContext(AuthContext).api;
