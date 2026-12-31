import { useEffect, useRef, useState } from 'react';

// 떠 있는 창을 안드로이드의 뒤로가기나 키보드의 Esc로 닫습니다. 화면은 이동하지 않습니다.
// 창이 여러 개면 마지막에 연 것부터 닫힙니다.
export const useCloseRequest = (onClose, isActive = true) => {
  const [closeCount, setCloseCount] = useState(0);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!isActive) return;

    // 뒤로가기를 받을 수 없는 이전 브라우저에서는 Esc만 처리합니다.
    if (!('CloseWatcher' in window)) {
      const handleKeyDown = (e) => e.key === 'Escape' && onCloseRef.current();
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }

    const watcher = new CloseWatcher();
    watcher.onclose = () => {
      onCloseRef.current();
      // 한 번 쓰면 끝나므로, 창이 남아 있으면(날짜 선택에서 입력 화면으로 돌아간 경우 등) 새로 만듭니다.
      setCloseCount((count) => count + 1);
    };
    return () => watcher.destroy();
  }, [isActive, closeCount]);
};
