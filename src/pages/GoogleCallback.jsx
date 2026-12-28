// src/pages/GoogleCallback.jsx

import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import LoginProgress from '../components/LoginProgress';
import { clearGoogleConsent, takeGoogleResult } from '../utils/googleLogin';

const GoogleCallback = () => {
  const navigate = useNavigate();
  const { api, loginWithToken } = useAuth();
  const [error, setError] = useState(null);
  const isStarted = useRef(false);

  // google-redirect.html이 localStorage에 남긴 결과로 로그인합니다.
  useEffect(() => {
    // 결과는 한 번만 꺼낼 수 있으므로, 이 effect가 다시 실행되어도 처음 한 번만 처리합니다.
    if (isStarted.current) return;
    isStarted.current = true;

    const processGoogleLogin = async () => {
      const result = takeGoogleResult();

      // 처리 중에 새로고침하는 등 결과가 이미 쓰인 경우에는 첫 화면으로 보냅니다.
      if (!result) {
        navigate('/', { replace: true });
        return;
      }
      if (result.error) {
        setError(result.error);
        return;
      }

      try {
        const { data } = await api.socialLogin('google', result.idToken);
        loginWithToken(data.accessToken, data.refreshToken, data.userId, data.username, data.email, 'google');
        clearGoogleConsent();
        navigate('/teams', { replace: true });
      } catch (err) {
        console.error('구글 로그인 처리 중 오류:', err.response?.data ?? err.message);
        setError(
          err.response
            ? err.response.data?.message || '로그인 처리 중 서버에서 오류가 발생했습니다.'
            : '구글 로그인에 실패했습니다. 네트워크 연결을 확인해주세요.'
        );
      }
    };

    processGoogleLogin();
  }, [api, loginWithToken, navigate]);

  return <LoginProgress label="구글" error={error} />;
};

export default GoogleCallback;
