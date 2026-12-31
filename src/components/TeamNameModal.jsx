import React, { useId, useState } from 'react';
import Button from './common/Button';
import Modal from './common/Modal';
import TextInput from './common/TextInput';

// 팀을 만들거나 이름을 바꿀 때 쓰는 창. currentName이 있으면 이름을 바꿉니다.
// onSubmit은 실패하면 화면에 보여줄 오류 메시지를, 성공하면 빈 값을 돌려줍니다.
const TeamNameModal = ({ currentName = '', onClose, onSubmit }) => {
  const formId = useId();
  const [name, setName] = useState(currentName);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const newName = name.trim();
  const canSubmit = newName !== '' && newName !== currentName && !isSubmitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    setError('');
    setIsSubmitting(true);
    const errorMessage = await onSubmit(newName);
    if (errorMessage) {
      setError(errorMessage);
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      title={currentName ? '팀 이름 수정' : '팀 추가'}
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" form={formId} disabled={!canSubmit}>
            {currentName ? '저장' : '팀 생성'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="mt-4">
        <TextInput
          type="text"
          aria-label="팀 이름"
          placeholder="새 팀 이름 (예: FC 서울 개발팀)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </form>
    </Modal>
  );
};

export default TeamNameModal;
