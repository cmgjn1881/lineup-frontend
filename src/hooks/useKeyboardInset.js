import { useEffect, useState } from 'react';

// 화면 키보드가 가린 아래쪽 높이(px). 키보드가 올라와도 화면 크기가 그대로인 브라우저(iPhone 등)에서
// 화면 아래에 붙은 시트를 키보드 위로 올릴 때 씁니다.
export const useKeyboardInset = () => {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const update = () => {
      const isZoomed = viewport.scale > 1.01; // 손가락으로 확대한 것은 키보드가 아닙니다.
      const hidden = window.innerHeight - viewport.offsetTop - viewport.height;
      setInset(isZoomed ? 0 : Math.max(0, Math.round(hidden)));
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, []);

  return inset;
};
