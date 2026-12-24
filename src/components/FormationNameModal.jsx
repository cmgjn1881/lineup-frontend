// src/components/FormationNameModal.jsx
import React from 'react';
import Button from './common/Button';
import Modal from './common/Modal';
import TextInput from './common/TextInput';

const FormationNameModal = ({ isOpen, onClose, onConfirm, value, onChange }) => {
  if (!isOpen) return null;

  return (
    <Modal
      title="포메이션 저장"
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button onClick={() => onConfirm()} disabled={!value.trim()}>
            저장
          </Button>
        </>
      }
    >
      <TextInput type="text" className="mt-4" placeholder="예: 공격형 4-3-3" value={value} onChange={onChange} />
    </Modal>
  );
};

export default FormationNameModal;
