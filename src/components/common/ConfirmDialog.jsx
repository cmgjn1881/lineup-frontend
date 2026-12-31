import React from 'react';
import Button from './Button';
import Modal from './Modal';

// 기본은 되돌릴 수 없는 동작(빨간 버튼)입니다. 일반 확인은 confirmVariant="neutral"을 씁니다.
const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = '확인',
  cancelText = '취소',
  confirmVariant = 'danger',
}) => {
  if (!isOpen) return null;

  return (
    <Modal
      title={title}
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            {cancelText}
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm}>
            {confirmText}
          </Button>
        </>
      }
    >
      <p className="mt-2 text-sm leading-relaxed text-ink-2 whitespace-pre-wrap break-keep">{message}</p>
    </Modal>
  );
};

export default ConfirmDialog;
