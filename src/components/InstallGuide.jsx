// src/components/InstallGuide.jsx

import React, { useState } from 'react';
import { Ellipsis, Share, SquarePlus } from 'lucide-react';
import {
  PLAY_STORE_URL,
  dismissInstallGuide,
  getInstallGuideType,
  getKakaoExternalUrl,
  isInstallGuideDismissed,
} from '../utils/installGuide';
import { useCloseRequest } from '../hooks/useCloseRequest';

const PRIMARY_BUTTON = 'block w-full py-3 rounded-xl bg-[#63FF70] text-black text-center font-semibold';

// 버튼으로 오해하지 않도록 테두리 없이 번호로 순서만 안내합니다.
const Step = ({ number, icon, children }) => (
  <li className="flex items-start gap-3">
    <span className="shrink-0 w-6 h-6 rounded-full bg-gray-700 text-white text-sm font-bold flex items-center justify-center">
      {number}
    </span>
    <span className="grow text-sm leading-6 text-white break-keep">{children}</span>
    <span className="shrink-0 text-gray-400">{icon}</span>
  </li>
);

const AddToHomeSteps = ({ browserName, shareHint }) => (
  <>
    <ol className="space-y-4">
      <Step number={1} icon={<Share className="w-6 h-6" />}>
        {browserName}의 <b>공유 버튼</b>을 누르세요.
        <span className="block text-xs text-gray-400">{shareHint}</span>
      </Step>
      <Step number={2} icon={<SquarePlus className="w-6 h-6" />}>
        목록에서 <b>홈 화면에 추가</b>를 누르세요.
        <span className="block text-xs text-gray-400">안 보이면 목록을 아래로 내리거나 더 보기를 누르세요.</span>
      </Step>
    </ol>
    <p className="mt-5 text-xs text-center text-[#63FF70]">추가한 뒤, 홈 화면의 앱에서 로그인하세요.</p>
  </>
);

const GUIDES = {
  android: {
    title: '어떻게 볼까요?',
    description: 'Android는 전용 앱으로 더 편하게 이용할 수 있어요.',
    dismissLabel: '웹에서 보기',
    content: () => (
      <a href={PLAY_STORE_URL} className={PRIMARY_BUTTON}>
        앱에서 보기
      </a>
    ),
  },
  'ios-safari': {
    title: '앱처럼 사용하기',
    description: '홈 화면에 추가하면 앱처럼 바로 열 수 있어요.',
    dismissLabel: '웹에서 계속 보기',
    content: () => <AddToHomeSteps browserName="Safari" shareHint="안 보이면 화면 아래의 ··· 버튼을 먼저 누르세요." />,
  },
  'ios-browser': {
    title: '앱처럼 사용하기',
    description: '홈 화면에 추가하면 앱처럼 바로 열 수 있어요.',
    dismissLabel: '웹에서 계속 보기',
    content: () => <AddToHomeSteps browserName="브라우저" shareHint="주소창 옆이나 브라우저 메뉴에 있어요." />,
  },
  'ios-kakao': {
    title: '앱처럼 사용하기',
    description: '카카오톡 안에서는 홈 화면에 추가할 수 없어요. 브라우저에서 열면 추가 방법을 알려드릴게요.',
    dismissLabel: '여기서 계속 보기',
    content: () => (
      <>
        <a href={getKakaoExternalUrl()} className={PRIMARY_BUTTON}>
          Safari로 열기
        </a>
        <p className="mt-2 text-xs text-center text-gray-400">기본 브라우저를 바꾸셨다면 그 브라우저로 열려요.</p>
      </>
    ),
  },
  'ios-inapp': {
    title: '앱처럼 사용하기',
    description: '지금 화면에서는 홈 화면에 추가할 수 없어요. Safari에서 열어 주세요.',
    dismissLabel: '여기서 계속 보기',
    content: () => (
      <ol className="space-y-4">
        <Step number={1} icon={<Ellipsis className="w-6 h-6" />}>
          지금 앱의 <b>메뉴 버튼</b>을 누르세요.
        </Step>
        <Step number={2} icon={<Share className="w-6 h-6" />}>
          <b>외부 브라우저로 열기</b> 또는 <b>Safari로 열기</b>를 누르세요.
        </Step>
      </ol>
    ),
  },
};

const InstallGuide = () => {
  const [type, setType] = useState(() => (isInstallGuideDismissed() ? null : getInstallGuideType()));

  const handleDismiss = () => {
    dismissInstallGuide(type);
    setType(null);
  };
  useCloseRequest(handleDismiss, !!type);

  if (!type) return null;

  const { title, description, dismissLabel, content } = GUIDES[type];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-guide-title"
        className="w-full max-w-md max-h-full overflow-y-auto p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] rounded-t-3xl border border-b-0 border-[#6B6B6B] bg-black"
      >
        <h2 id="install-guide-title" className="text-xl font-bold text-center text-white">
          {title}
        </h2>
        <p className="mt-2 mb-5 text-sm text-center text-[#D9D9D9] break-keep">{description}</p>
        {content()}
        <button onClick={handleDismiss} className="block w-full mt-3 py-3 text-sm text-gray-400 hover:text-white">
          {dismissLabel}
        </button>
      </div>
    </div>
  );
};

export default InstallGuide;
