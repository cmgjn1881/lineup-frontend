// src/pages/SocialCallback.jsx

import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import LoginProgress from '../components/LoginProgress';
import { needsTeamChoice, toAccountMerge } from '../utils/accountMerge';
import { LoginError, getLoginPurpose } from '../utils/loginRequest';
import { SOCIAL_PROVIDERS } from '../utils/socialProviders';

const getErrorMessage = (err, label) => {
  if (err instanceof LoginError) return err.message;
  if (!err.response) return `${label} 로그인에 실패했습니다. 네트워크 연결을 확인해주세요.`;
  const { error_description: description, message } = err.response.data ?? {};
  return description || message || '로그인 처리 중 서버에서 오류가 발생했습니다.';
};

// 카카오나 구글에서 돌아온 뒤 우리 서버에 로그인하거나, 로그인한 계정에 연결하는 화면. provider: 'kakao' | 'google'
const SocialCallback = ({ provider }) => {
  const navigate = useNavigate();
  const { api, loginWithToken } = useAuth();
  const [error, setError] = useState(null);
  const isStarted = useRef(false);
  const { label } = SOCIAL_PROVIDERS[provider];
  const [isLinking] = useState(() => getLoginPurpose(provider) === 'link'); // 요청 정보는 곧 지워지므로 처음에 읽어 둡니다.

  useEffect(() => {
    // 돌아온 결과는 한 번만 쓸 수 있으므로, 이 effect가 다시 실행되어도 처음 한 번만 처리합니다.
    if (isStarted.current) return;
    isStarted.current = true;

    const login = async (token) => {
      const { data } = await api.socialLogin(provider, token);
      loginWithToken(data, provider);
      navigate('/teams', { replace: true });
    };

    const link = async (token) => {
      try {
        await api.linkAccount(provider, token);
        toast.success(`${label} 계정을 연결했어요.`);
        navigate('/profile', { replace: true });
      } catch (err) {
        if (err.response?.status !== 409) throw err;
        // 그 계정에 이미 팀이 있으면 사용자가 확인한 뒤에 합칩니다.
        const merge = toAccountMerge(err.response.data);
        navigate(needsTeamChoice(merge) ? '/profile/merge' : '/profile', { replace: true, state: { merge } });
      }
    };

    const processLogin = async () => {
      const { getToken, onSuccess } = SOCIAL_PROVIDERS[provider];
      try {
        const token = await getToken();
        // 처리 중에 새로고침하는 등 결과가 이미 쓰인 경우에는 로딩에 갇히지 않도록 첫 화면으로 보냅니다.
        if (!token) {
          navigate(isLinking ? '/profile' : '/', { replace: true });
          return;
        }
        await (isLinking ? link(token) : login(token));
        onSuccess?.();
      } catch (err) {
        console.error(`${label} 로그인 처리 중 오류:`, err.response?.data ?? err.message);
        setError(getErrorMessage(err, label));
      }
    };

    processLogin();
  }, [api, isLinking, label, loginWithToken, navigate, provider]);

  return <LoginProgress label={label} error={error} isLinking={isLinking} />;
};

export default SocialCallback;
