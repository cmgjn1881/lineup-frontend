import React from 'react';
import GoogleIcon from './GoogleIcon';
import KakaoIcon from './KakaoIcon';

const BADGES = {
  kakao: { Icon: KakaoIcon, className: 'bg-kakao text-[#191600]' },
  google: { Icon: GoogleIcon, className: 'bg-white' },
};

// 로그인 수단을 나타내는 동그란 로고. size는 px 단위입니다.
const SocialBadge = ({ provider, size }) => {
  const { Icon, className } = BADGES[provider];
  return (
    <span
      className={`grid place-items-center rounded-full shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Icon size={Math.round(size * 0.62)} />
    </span>
  );
};

export default SocialBadge;
