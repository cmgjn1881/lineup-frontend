import React from 'react';
import toast from 'react-hot-toast';
import { GOOGLE_CLIENT_ID, startGoogleLogin } from '../utils/googleLogin';
import { isInAppBrowser } from '../utils/installGuide';
import GoogleIcon from './GoogleIcon';

const GoogleLoginButton = () => {
  const handleGoogleLogin = () => {
    // 구글은 카카오톡 같은 앱 안의 브라우저에서 로그인하는 것을 막습니다.
    if (isInAppBrowser()) {
      toast.error('앱 안에서는 구글 로그인을 할 수 없어요. Safari나 Chrome에서 열어 주세요.');
      return;
    }
    startGoogleLogin();
  };

  // 환경 변수가 없는 배포에서는 구글 오류 화면으로 보내지 않도록 버튼을 숨깁니다.
  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <button
      onClick={handleGoogleLogin}
      className="mt-2 w-full h-12.5 rounded-control bg-white text-[#1f1f1f] text-body font-bold flex items-center justify-center gap-1.5 transition duration-150 active:scale-98"
    >
      <GoogleIcon size={18} />
      구글로 시작하기
    </button>
  );
};

export default GoogleLoginButton;
