// src/components/common/LoadingOverlay.jsx

import React from 'react';
import { Loader2 } from 'lucide-react';

// 헤더 아래의 화면을 덮습니다. 목록을 내린 상태에서도 보이도록 화면에 고정합니다.
const LoadingOverlay = ({ isActive, mainText, subText }) => {
  if (!isActive) return null;

  return (
    <div role="status" className="fixed inset-x-0 top-14 bottom-0 md:max-w-md md:mx-auto bg-black/70 flex flex-col items-center justify-center z-50">
      <Loader2 className="w-10 h-10 text-accent animate-spin" />
      <p className="mt-4 text-title text-ink font-semibold">{mainText}</p>
      <p className="mt-1 text-sm text-ink-2">{subText}</p>
    </div>
  );
};

export default LoadingOverlay;
