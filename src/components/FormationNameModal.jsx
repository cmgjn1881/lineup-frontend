// src/components/FormationNameModal.jsx
import React from 'react';
import Button from './common/Button';
import Modal from './common/Modal';
import TextInput from './common/TextInput';
import { MATCH_TEXT_MAX_LENGTH } from '../utils/matchInfo';

const Field = ({ label, children }) => (
  <label className="block">
    <span className="block mb-1.5 text-label font-semibold text-ink-2">{label}</span>
    {children}
  </label>
);

const FormationNameModal = ({ isOpen, onClose, onConfirm, value, onChange, match, onMatchChange }) => {
  if (!isOpen) return null;

  const handleMatchChange = (e) => onMatchChange({ ...match, [e.target.name]: e.target.value });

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
      <div className="mt-4 space-y-3">
        <Field label="이름">
          <TextInput type="text" placeholder="예: 공격형 4-3-3" value={value} onChange={onChange} />
        </Field>

        <p className="pt-2 text-sm font-bold text-ink">
          경기 정보 <span className="font-medium text-ink-3">선택</span>
        </p>
        <Field label="상대 팀">
          <TextInput
            type="text"
            name="opponent"
            placeholder="예: 강남 유나이티드"
            maxLength={MATCH_TEXT_MAX_LENGTH}
            value={match.opponent}
            onChange={handleMatchChange}
          />
        </Field>
        <Field label="경기 일시">
          {/* iPhone에서 입력창이 모달보다 넓어지지 않도록 기본 모양을 없앱니다. */}
          <TextInput
            type="datetime-local"
            name="matchAt"
            className="block min-w-0 appearance-none text-left"
            value={match.matchAt}
            onChange={handleMatchChange}
          />
        </Field>
        <Field label="장소">
          <TextInput
            type="text"
            name="matchPlace"
            placeholder="예: 탄천 풋살장"
            maxLength={MATCH_TEXT_MAX_LENGTH}
            value={match.matchPlace}
            onChange={handleMatchChange}
          />
        </Field>
      </div>
    </Modal>
  );
};

export default FormationNameModal;
