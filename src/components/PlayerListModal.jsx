// src/components/PlayerListModal.jsx

import React from 'react';
import Button from './common/Button';
import Modal from './common/Modal';

const PlayerListModal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <Modal
      title={title}
      actions={
        <Button variant="secondary" onClick={onClose}>
          닫기
        </Button>
      }
    >
      {children}
    </Modal>
  );
};

export default PlayerListModal;
