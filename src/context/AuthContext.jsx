// src/context/AuthContext.jsx

import React, { useState, useCallback, useMemo } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL, ApiClient } from '../api/ApiClient';
import { requireGoogleConsent } from '../utils/googleLogin';
import { AuthContext } from './AuthContextDefinition';

// 로그인할 때 저장하는 값. 토큰은 ApiClient가 요청할 때마다 여기서 바로 읽습니다.
const STORAGE_KEYS = ['accessToken', 'refreshToken', 'userId', 'userName', 'userEmail', 'isSocial', 'socialProvider'];

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => !!localStorage.getItem('accessToken') && !!localStorage.getItem('userName')
  );
  const [userName, setUserName] = useState(() => localStorage.getItem('userName'));
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem('userEmail'));
  const [isSocial, setIsSocial] = useState(() => localStorage.getItem('isSocial') === 'true');
  // 'kakao' | 'google'. 구글 로그인이 생기기 전에 로그인한 사용자는 값이 없으며 모두 카카오입니다.
  const [socialProvider, setSocialProvider] = useState(() => localStorage.getItem('socialProvider') ?? 'kakao');

  const clearAuthData = useCallback(() => {
    STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    setUserName(null);
    setUserEmail(null);
    setIsSocial(false);
    setIsAuthenticated(false);
  }, []);

  // reason: 'user'(직접 로그아웃) | 'session_expired'(토큰 만료)
  const logout = useCallback(
    async (reason) => {
      const accessToken = localStorage.getItem('accessToken');

      if (accessToken && reason === 'user') {
        try {
          await axios.post(`${API_BASE_URL}/auth/logout`, {}, { headers: { Authorization: `Bearer ${accessToken}` } });
        } catch (err) {
          console.error('백엔드 로그아웃 요청 실패:', err);
        }
      }

      clearAuthData();

      if (reason === 'session_expired') {
        toast.error('세션이 만료되어 자동으로 로그아웃되었습니다. 다시 로그인해주세요.');
      } else {
        toast.success('로그아웃되었습니다.');
      }
    },
    [clearAuthData]
  );

  const refreshTokens = useCallback((accessToken, refreshToken) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
  }, []);

  // 소셜 로그인으로 받은 서비스 토큰과 사용자 정보를 저장합니다. 이메일은 없을 수 있습니다.
  const loginWithToken = useCallback(
    (accessToken, refreshToken, userId, username, email, provider) => {
      refreshTokens(accessToken, refreshToken);
      localStorage.setItem('userId', userId);
      localStorage.setItem('userName', username);
      localStorage.setItem('isSocial', 'true');
      localStorage.setItem('socialProvider', provider);
      if (email) localStorage.setItem('userEmail', email);

      setUserName(username);
      if (email) setUserEmail(email);
      setIsSocial(true);
      setSocialProvider(provider);
      setIsAuthenticated(true);
    },
    [refreshTokens]
  );

  const api = useMemo(() => new ApiClient(refreshTokens, logout), [refreshTokens, logout]);

  const executeWithdraw = useCallback(async () => {
    try {
      await api.withdraw();
      if (socialProvider === 'google') requireGoogleConsent();

      toast.success('계정이 성공적으로 탈퇴되었습니다.');
      clearAuthData();
      window.location.href = '/'; // 로그인 페이지로 리디렉션
    } catch (err) {
      console.error('계정 탈퇴 실패:', err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        toast.error('인증 정보가 유효하지 않아 탈퇴 처리에 실패했습니다. 다시 로그인해 주세요.');
      } else {
        toast.error(err.response?.data?.message || '계정 탈퇴 중 오류가 발생했습니다.');
      }
    }
  }, [api, clearAuthData, socialProvider]);

  const authContextValue = useMemo(
    () => ({
      api,
      isAuthenticated,
      userEmail,
      userName,
      isSocial,
      socialProvider,
      loginWithToken,
      logout,
      executeWithdraw,
    }),
    [api, isAuthenticated, userEmail, userName, isSocial, socialProvider, loginWithToken, logout, executeWithdraw]
  );

  return <AuthContext.Provider value={authContextValue}>{children}</AuthContext.Provider>;
};
