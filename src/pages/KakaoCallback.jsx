// src/pages/KakaoCallback.jsx

import React, { useEffect, useRef, useState, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useApiClient } from '../api/ApiClient';
import { useAuth } from '../context/useAuth';
import LoginProgress from '../components/LoginProgress';

const KakaoCallback = () => {
  const navigate = useNavigate();
  const api = useApiClient();
  const auth = useAuth();
  const [error, setError] = useState(null);
  const isStarted = useRef(false);

  // 인가 코드를 카카오 토큰으로 바꿉니다.
  const getKakaoToken = useCallback(async (code) => {
    const KAKAO_CLIENT_ID = import.meta.env.VITE_KAKAO_CLIENT_ID;
    const KAKAO_REDIRECT_URI = `${window.location.origin}/kakao-redirect.html`;
    const KAKAO_CLIENT_SECRET = import.meta.env.VITE_KAKAO_CLIENT_SECRET;

    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: KAKAO_CLIENT_ID,
      redirect_uri: KAKAO_REDIRECT_URI,
      code: code,
    });

    // 카카오 콘솔에서 client_secret을 켠 경우에만 보냅니다. (현재는 사용하지 않음)
    if (KAKAO_CLIENT_SECRET) {
      params.append('client_secret', KAKAO_CLIENT_SECRET);
    }

    const response = await axios.post('https://kauth.kakao.com/oauth/token', params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
      },
    });

    const kakaoAccessToken = response.data.access_token;
    if (!kakaoAccessToken) {
      throw new Error('카카오 엑세스 토큰 발급에 실패했습니다.');
    }
    return kakaoAccessToken;
  }, []);

  // 카카오 토큰으로 우리 서버에 로그인합니다.
  const loginToServer = useCallback(
    async (kakaoAccessToken) => {
      const serverResponse = await api.socialLogin('kakao', kakaoAccessToken);
      const { accessToken, refreshToken, userId, username, email } = serverResponse.data;
      auth.loginWithToken(accessToken, refreshToken, userId, username, email, 'kakao');
      navigate('/teams', { replace: true });
    },
    [api, auth, navigate]
  );

  // kakao-redirect.html이 localStorage에 남긴 인가 코드로 로그인합니다.
  useEffect(() => {
    // 인가 코드는 한 번만 쓸 수 있으므로, 이 effect가 다시 실행되어도 처음 한 번만 처리합니다.
    if (isStarted.current) return;
    isStarted.current = true;

    const processKakaoLogin = async () => {
      const code = localStorage.getItem('kakao-code');
      const kakaoError = localStorage.getItem('kakao-error');

      // 사용한 코드는 즉시 삭제하여 보안을 강화합니다.
      localStorage.removeItem('kakao-code');
      localStorage.removeItem('kakao-error');

      if (kakaoError) {
        const parsedError = JSON.parse(kakaoError);
        const errorMessage = parsedError.error_description || '카카오 인증 중 오류가 발생했습니다.';
        setError(errorMessage);
        console.error('카카오 인증 오류:', parsedError);
        return;
      }

      // 처리 중에 새로고침하는 등 코드가 이미 쓰인 경우에는 로딩에 갇히지 않도록 첫 화면으로 보냅니다.
      if (!code) {
        navigate('/', { replace: true });
        return;
      }

      try {
        const kakaoAccessToken = await getKakaoToken(code);
        await loginToServer(kakaoAccessToken);
      } catch (err) {
        if (err.response) {
          console.error('카카오 로그인 처리 중 서버 오류:', err.response.data);
          setError(
            err.response.data.error_description ||
              err.response.data.message ||
              '로그인 처리 중 서버에서 오류가 발생했습니다.'
          );
        } else {
          console.error('카카오 로그인 처리 중 네트워크 오류:', err.message);
          setError('카카오 로그인에 실패했습니다. 네트워크 연결을 확인해주세요.');
        }
      }
    };

    processKakaoLogin();
  }, [getKakaoToken, loginToServer, navigate]);

  return <LoginProgress label="카카오" error={error} />;
};

export default KakaoCallback;
