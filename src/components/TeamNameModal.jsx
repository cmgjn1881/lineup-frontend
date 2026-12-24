import React, { useId, useState } from 'react';
import Button from './common/Button';
import Modal from './common/Modal';
import TextInput from './common/TextInput';

// onSubmit은 실패하면 화면에 보여줄 오류 메시지를, 성공하면 빈 값을 돌려줍니다.
const TeamNameModal = ({ onClose, onSubmit }) => {
  const formId = useId();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || isSubmitting) return;

    setError('');
    setIsSubmitting(true);
    const errorMessage = await onSubmit(name.trim());
    if (errorMessage) {
      setError(errorMessage);
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      title="팀 추가"
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" form={formId} disabled={!name.trim() || isSubmitting}>
            팀 생성
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="mt-4">
        <TextInput
          type="text"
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
