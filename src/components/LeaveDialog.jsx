import React from 'react';
import Button from './common/Button';
import Modal from './common/Modal';

// 저장하지 않고 나가려 할 때 띄웁니다. 창 바깥을 누르거나 뒤로가기를 하면 닫고 화면에 머무릅니다.
const LeaveDialog = ({ isOpen, onStay, onLeave, onSave }) => {
  if (!isOpen) return null;

  return (
    <Modal
      title="저장하지 않은 변경사항이 있어요"
      onClose={onStay}
      onBackdropClick={onStay}
      actions={
        <>
          <Button variant="secondary" onClick={onLeave}>
            나가기
          </Button>
          <Button variant="neutral" onClick={onSave}>
            저장하기
          </Button>
        </>
      }
    >
      <p className="mt-2 text-sm leading-relaxed text-ink-2 break-keep">지금 나가면 바꾼 내용이 사라져요.</p>
    </Modal>
  );
};

export default LeaveDialog;
