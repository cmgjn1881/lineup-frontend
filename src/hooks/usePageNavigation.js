// src/hooks/usePageNavigation.js

import { useEffect, useState } from 'react';
import { useBlocker } from 'react-router-dom';

export const usePageNavigation = (isDirty, onResetConfirm) => {
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false });

  // 변경 사항이 있을 때만 페이지 이동을 막습니다.
  // REPLACE는 저장하거나 불러온 포메이션에 맞춰 주소만 바꾸는 경우이므로 막지 않습니다.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation, historyAction }) =>
      isDirty && historyAction !== 'REPLACE' && currentLocation.pathname !== nextLocation.pathname
  );

  // 나갈지 묻는 동안 저장이 끝났으면 더 물을 필요가 없습니다.
  useEffect(() => {
    if (!isDirty && blocker.state === 'blocked') blocker.reset();
  }, [isDirty, blocker]);

  // 새로고침하거나 탭을 닫을 때는 브라우저의 확인 창을 띄웁니다. (문구는 바꿀 수 없고, 아이폰에서는 뜨지 않을 수 있습니다.)
  useEffect(() => {
    if (!isDirty) return;
    const askBeforeUnload = (e) => e.preventDefault();
    window.addEventListener('beforeunload', askBeforeUnload);
    return () => window.removeEventListener('beforeunload', askBeforeUnload);
  }, [isDirty]);

  // 포메이션 초기화 핸들러
  const handleReset = () => {
    setConfirmDialog({
      isOpen: true,
      title: '포메이션 초기화',
      message: '정말로 현재 포메이션을 초기 상태로 되돌리시겠습니까?\n저장되지 않은 변경 사항은 손실됩니다.',
      onConfirm: onResetConfirm,
      confirmText: '초기화',
      cancelText: '취소',
    });
  };

  return {
    confirmDialog,
    setConfirmDialog,
    handleReset,
    isLeaveBlocked: blocker.state === 'blocked',
    leave: () => blocker.proceed?.(),
    stay: () => blocker.reset?.(),
  };
};
