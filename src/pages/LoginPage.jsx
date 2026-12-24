// src/pages/LoginPage.jsx

import React from 'react';
import InstallGuide from '../components/InstallGuide';
import KakaoLoginButton from '../components/KakaoLoginButton';
import mainLogo from '../assets/mainlogo.webp';
import mainText from '../assets/MainText.png';

const LoginPage = () => (
  <div className="p-4 max-w-sm mx-auto">
    <div className="flex flex-col justify-center items-center h-[calc(100vh-8rem)]">
      <img src={mainText} alt="Squad Builder" className="w-64 mb-4" />
      <img src={mainLogo} alt="Lineup Maker Logo" className="w-48 mb-10" />
      <KakaoLoginButton />
    </div>
    {/* 기기별 앱 설치/홈 화면 추가 안내 */}
    <InstallGuide />
  </div>
);

export default LoginPage;
