import React from 'react';
import { kakaoLogin } from '../utils/kakaoLogin';
import KakaoIcon from './KakaoIcon';

const KakaoLoginButton = () => (
  <button
    onClick={() => kakaoLogin.start()}
    className="w-full h-12.5 rounded-control bg-kakao text-[#191600] text-body font-bold flex items-center justify-center gap-1.5 transition duration-150 active:scale-98"
  >
    <KakaoIcon size={18} />
    카카오로 시작하기
  </button>
);

export default KakaoLoginButton;
