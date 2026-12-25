// src/pages/KakaoLoginButton.jsx
import React from 'react';
import KakaoIcon from './KakaoIcon';

const KakaoLoginButton = () => {
  const handleKakaoLogin = () => {
    const KAKAO_CLIENT_ID = import.meta.env.VITE_KAKAO_CLIENT_ID;
    const KAKAO_REDIRECT_URI = `${window.location.origin}/kakao-redirect.html`;

    const KAKAO_AUTH_URL = `https://kauth.kakao.com/oauth/authorize?response_type=code&client_id=${KAKAO_CLIENT_ID}&redirect_uri=${KAKAO_REDIRECT_URI}&scope=profile_nickname,account_email`;
    window.location.href = KAKAO_AUTH_URL;
  };

  return (
    <button
      onClick={handleKakaoLogin}
      className="w-full h-12.5 rounded-control bg-kakao text-[#191600] text-body font-bold flex items-center justify-center gap-1.5 transition duration-150 active:scale-98"
    >
      <KakaoIcon size={18} />
      카카오로 시작하기
    </button>
  );
};

export default KakaoLoginButton;
