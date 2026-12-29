import React from 'react';
import { googleLogin } from '../utils/googleLogin';
import GoogleIcon from './GoogleIcon';

const GoogleLoginButton = () => {
  if (!googleLogin.isAvailable) return null;

  return (
    <button
      onClick={() => googleLogin.start()}
      className="mt-2 w-full h-12.5 rounded-control bg-white text-[#1f1f1f] text-body font-bold flex items-center justify-center gap-1.5 transition duration-150 active:scale-98"
    >
      <GoogleIcon size={18} />
      구글로 시작하기
    </button>
  );
};

export default GoogleLoginButton;
