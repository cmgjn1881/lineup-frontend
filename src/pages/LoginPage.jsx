// src/pages/LoginPage.jsx

import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import FormationThumbnail from '../components/FormationThumbnail';
import GoogleLoginButton from '../components/GoogleLoginButton';
import InstallGuide from '../components/InstallGuide';
import KakaoLoginButton from '../components/KakaoLoginButton';
import { PRIVACY_POLICY_URL } from '../utils/links';

// 예시로 보여주는 4-3-3 배치: [x(%), y(%), 등번호]
const EXAMPLE_POINTS = [
  [50, 90, 1], [14, 71, 2], [37, 74, 4], [63, 74, 5], [86, 71, 3], [25, 50, 8],
  [50, 55, 6], [75, 50, 10], [17, 24, 7], [50, 18, 9], [83, 24, 11],
].map(([x, y, backNumber]) => ({
  coordX: x * 10,
  coordY: y * 10,
  backNumber,
  position: backNumber === 1 ? 'GK' : 'MF',
}));

const LoginPage = () => (
  <>
    <div className="h-full px-5.5 pt-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))] low:pt-5 low:pb-3 flex flex-col font-app text-ink">
      <BrandLogo />
      <h1 className="mt-7 low:mt-4 text-[27px] leading-[1.35] font-bold tracking-[-0.03em]">
        이번 주 라인업,
        <br />
        단톡방에 올리기 전에
        <br />
        여기서 짜요
      </h1>
      {/* 낮은 화면에서는 버튼이 가려지지 않도록 경기장이 줄어듭니다. */}
      <FormationThumbnail
        points={EXAMPLE_POINTS}
        shirtClassName="w-4.5"
        className="mt-7 low:mt-4 w-full h-62.5 min-h-30 rounded-card"
      />
      <div className="mt-auto pt-5 shrink-0">
        <KakaoLoginButton />
        <GoogleLoginButton />
        <Link
          to="/teams"
          className="mt-1.5 h-11 flex items-center justify-center text-sm text-ink-2 hover:text-ink transition duration-150"
        >
          로그인 없이 둘러보기
        </Link>
        <a
          href={PRIVACY_POLICY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="h-8 flex items-center justify-center text-label text-ink-2 underline underline-offset-2 hover:text-ink transition duration-150"
        >
          개인정보처리방침
        </a>
      </div>
    </div>
    {/* 기기별 앱 설치/홈 화면 추가 안내 */}
    <InstallGuide />
  </>
);

export default LoginPage;
