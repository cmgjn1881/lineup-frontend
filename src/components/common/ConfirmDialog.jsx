import React from 'react';
import Button from './Button';
import Modal from './Modal';

const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message, confirmText = '확인', cancelText = '취소' }) => {
  if (!isOpen) return null;

  return (
    <Modal
      title={title}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            {cancelText}
          </Button>
          <Button variant="danger" onClick={onConfirm}>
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
