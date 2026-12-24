// src/components/PlayerFormModal.jsx

import React, { useState, useEffect, useId, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import TextInput from './common/TextInput';
import Button from './common/Button';
import Modal from './common/Modal';
import { POSITION_GROUPS } from '../utils/positions';
import { POSITION_STYLES } from '../utils/positionStyles';

const PlayerFormModal = ({ isOpen, onClose, onSubmit, initialData, isSubmitting, error: propError }) => {
  // 💡 PlayerForm의 상태 관리 로직을 가져옵니다.
  const defaultData = useMemo(() => ({ name: '', position: '', backNumber: '' }), []);
  const [formData, setFormData] = useState({ ...defaultData, ...(initialData || {}) });
  const [localError, setLocalError] = useState('');
  const formId = useId();

  useEffect(() => {
    const data = initialData || {};
    // 💡 [수정] 'backNumber' 또는 'number' 속성을 모두 확인하여 등번호를 가져옵니다.
    const rawBackNumber = data.backNumber ?? data.number;
    const backNumberString = rawBackNumber !== undefined && rawBackNumber !== null ? String(rawBackNumber) : '';
    setFormData({ ...defaultData, ...data, backNumber: backNumberString });
    setLocalError('');
  }, [initialData, defaultData]);

  // 💡 PlayerForm의 핸들러 함수들을 가져옵니다.
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePositionSelect = (positionValue) => {
    setFormData((prev) => ({ ...prev, position: positionValue }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');
    if (!formData.name || !formData.position || !formData.backNumber) {
      setLocalError('모든 필드를 입력해주세요.');
      return;
    }
    onSubmit(formData);
  };

  const currentError = propError || localError;

  // 💡 [수정] 모든 훅이 호출된 후에 조건부 렌더링을 처리합니다.
  if (!isOpen) return null;

  const isEditMode = !!initialData;
  const submitLabel = isEditMode ? '수정' : '등록';

  return (
    <Modal
      title={isEditMode ? '선수 정보 수정' : '새 선수 등록'}
      actions={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            취소
          </Button>
          <Button type="submit" form={formId} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> 처리 중...
              </>
            ) : (
              submitLabel
            )}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="mt-4 space-y-2.5">
        {currentError && <p className="text-sm text-danger">{currentError}</p>}
        <p className="text-sm font-semibold text-ink-2">포지션 선택</p>
        <div className="flex gap-2">
          {POSITION_GROUPS.map((pos) => (
            <button
              key={pos}
              type="button"
              onClick={() => handlePositionSelect(pos)}
              aria-pressed={formData.position === pos}
              className={`flex-1 h-11 rounded-control text-body font-bold transition duration-150 active:scale-98 ${
                formData.position === pos ? `${POSITION_STYLES[pos]} ring-1 ring-current` : 'bg-surface-1 text-ink-2'
              }`}
            >
              {pos}
            </button>
          ))}
        </div>
        <TextInput
          type="text"
          name="name"
          placeholder="선수 이름 (예: 손흥민)"
          value={formData.name}
          onChange={handleChange}
          required
        />
        <TextInput
          type="number"
          name="backNumber"
          placeholder="등번호 (예: 7)"
          value={formData.backNumber}
          onChange={handleChange}
          required
          min="1"
          max="99"
        />
      </form>
    </Modal>
  );
};

export default PlayerFormModal;
