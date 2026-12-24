// src/components/PlayerDetailModal.jsx
import React from 'react';
import PlayerCard from './PlayerCard';
import Button from './common/Button';
import Modal from './common/Modal';

const PlayerDetailModal = ({ isOpen, onClose, selectedSlot, onRemove, onModify }) => {
  if (!isOpen || !selectedSlot) return null;

  return (
    <Modal
      title="선수 정보"
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button variant="danger" onClick={onRemove}>
            제거
          </Button>
          <Button onClick={onModify}>수정</Button>
        </>
      }
    >
      <div className="mt-4 flex justify-center">
        {/* posKey를 position으로 매핑합니다. */}
        <PlayerCard player={{ ...selectedSlot, position: selectedSlot.posKey }} />
      </div>
    </Modal>
  );
};

export default PlayerDetailModal;
