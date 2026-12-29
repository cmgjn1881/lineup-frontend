import React from 'react';
import { useNavigate } from 'react-router-dom';
import Button from './common/Button';
import Mascot from './Mascot';
import Splash from './Splash';

// 소셜 로그인을 처리하는 동안과 실패했을 때의 화면. label은 '카카오' 같은 로그인 수단의 이름입니다.
// isLinking이면 로그인이 아니라 이미 로그인한 계정에 연결하는 중입니다.
const LoginProgress = ({ label, error, isLinking }) => {
  const navigate = useNavigate();

  if (error) {
    return (
      <div className="h-full px-5.5 flex flex-col items-center justify-center text-center">
        <Mascot className="w-21 -mb-7 z-10" />
        <div role="alert" className="w-full px-5 pt-11 pb-5 rounded-modal bg-surface-2">
          <h1 className="text-lg leading-6 font-bold text-ink">{isLinking ? '연결하지 못했어요' : '로그인하지 못했어요'}</h1>
          <p className="mt-2 text-sm leading-5.5 font-medium text-ink-2 break-keep wrap-anywhere">{error}</p>
          <Button
            variant="neutral"
            onClick={() => navigate(isLinking ? '/profile' : '/', { replace: true })}
            className="mt-5.5 h-12 w-full"
          >
            {isLinking ? '내 정보로 돌아가기' : '로그인 화면으로 돌아가기'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Splash>
      <p
        role="status"
        className="absolute inset-x-0 bottom-[calc(3rem+env(safe-area-inset-bottom))] text-center text-sm font-medium tracking-normal text-ink-2"
      >
        {isLinking ? `${label} 계정을 연결하는 중이에요` : `${label} 로그인 중이에요`}
      </p>
    </Splash>
  );
};

export default LoginProgress;
