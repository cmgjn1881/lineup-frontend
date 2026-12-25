import { useEffect, useRef } from 'react';

const DRAG_START_PX = 6; // 이보다 적게 움직이면 탭으로 봅니다.
const CLOSE_DISTANCE_PX = 80;
const CLOSE_SPEED = 0.5; // px/ms. 짧게 튕기듯 내려도 닫힙니다.
const CLOSE_MS = 180;

// 아래로 끌어서 닫는 시트. ref를 시트에, data-drag-handle을 마우스로도 끌 수 있는 윗부분에 붙입니다.
// 손가락으로는 시트 어디서든 끌 수 있고, 안쪽 목록을 스크롤한 상태라면 맨 위로 돌아온 뒤에 끌립니다.
// 시간 휠처럼 직접 위아래로 굴리는 영역에는 data-no-sheet-drag를 붙여 제외합니다.
export const useDragToClose = (onClose) => {
  const ref = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const sheet = ref.current;
    let gesture = null;
    let closeTimer;

    const getScrollTop = (target) => {
      for (let el = target; el && el !== sheet; el = el.parentElement) if (el.scrollTop > 0) return el.scrollTop;
      return 0;
    };
    const slideTo = (transform) => {
      sheet.style.transition = `transform ${CLOSE_MS}ms ease-out`;
      sheet.style.transform = transform;
    };

    const start = (target, y) => {
      if (closeTimer || target.closest('[data-no-sheet-drag]')) return;
      gesture = { y, time: performance.now(), distance: 0, isDragging: false, canDrag: getScrollTop(target) === 0 };
    };

    const move = (event, y) => {
      if (!gesture?.canDrag) return;
      const distance = y - gesture.y;
      if (!gesture.isDragging) {
        // 위로 움직이면 목록 스크롤이므로, 이번 동작에서는 시트를 끌지 않습니다.
        if (distance < 0) gesture.canDrag = false;
        if (distance <= 0) return;
        if (event.cancelable) event.preventDefault();
        if (distance < DRAG_START_PX) return;
        gesture.isDragging = true;
      }
      if (event.cancelable) event.preventDefault();
      gesture.distance = Math.max(0, distance);
      sheet.style.transition = 'none';
      sheet.style.transform = `translateY(${gesture.distance}px)`;
    };

    const end = () => {
      if (gesture?.isDragging) {
        const { distance, time } = gesture;
        if (distance > CLOSE_DISTANCE_PX || distance / (performance.now() - time) > CLOSE_SPEED) {
          slideTo('translateY(100%)');
          closeTimer = setTimeout(() => onCloseRef.current(), CLOSE_MS);
        } else {
          slideTo('');
        }
      }
      gesture = null;
    };
    const cancel = () => {
      if (gesture?.isDragging) slideTo('');
      gesture = null;
    };

    const onTouchStart = (e) => (e.touches.length === 1 ? start(e.target, e.touches[0].clientY) : cancel());
    const onTouchMove = (e) => move(e, e.touches[0].clientY);
    const onMouseMove = (e) => move(e, e.clientY);
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      end();
    };
    const onMouseDown = (e) => {
      if (e.button !== 0 || !e.target.closest('[data-drag-handle]')) return;
      start(e.target, e.clientY);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    };

    sheet.addEventListener('touchstart', onTouchStart, { passive: true });
    sheet.addEventListener('touchmove', onTouchMove, { passive: false }); // 끄는 동안 스크롤을 막습니다.
    sheet.addEventListener('touchend', end);
    sheet.addEventListener('touchcancel', cancel);
    sheet.addEventListener('mousedown', onMouseDown);
    return () => {
      clearTimeout(closeTimer);
      sheet.removeEventListener('touchstart', onTouchStart);
      sheet.removeEventListener('touchmove', onTouchMove);
      sheet.removeEventListener('touchend', end);
      sheet.removeEventListener('touchcancel', cancel);
      sheet.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  return ref;
};
