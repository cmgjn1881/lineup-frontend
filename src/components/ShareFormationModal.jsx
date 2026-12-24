// src/components/ShareFormationModal.jsx (작성 가이드)

import React, { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import Button from './common/Button';
import Modal from './common/Modal';

const ShareFormationModal = ({ isOpen, onClose, onSubmit, formationsByQuarter }) => {
  // 1. 사용자가 선택한 쿼터를 저장할 상태를 만듭니다. (초기값: 빈 배열)
  const [selectedQuarters, setSelectedQuarters] = useState([]);

  // 2. 선수가 한 명이라도 배치된 쿼터만 필터링하여 선택지로 보여줍니다.
  const availableQuarters = useMemo(() => {
    return Object.keys(formationsByQuarter)
      .filter((q) => formationsByQuarter[q].some((player) => player.dbPlayerId))
      .sort((a, b) => a - b); // 쿼터 번호 순으로 정렬
  }, [formationsByQuarter]);

  // 3. 쿼터 체크박스를 클릭할 때마다 선택/해제하는 함수를 만듭니다.
  const handleToggleQuarter = (quarter) => {
    setSelectedQuarters((prev) => (prev.includes(quarter) ? prev.filter((q) => q !== quarter) : [...prev, quarter]));
  };

  // 4. '이미지 생성' 버튼 클릭 시 실행될 함수를 만듭니다.
  const handleSubmit = () => {
    if (selectedQuarters.length === 0) {
      toast.error('공유할 쿼터를 하나 이상 선택해주세요.');
      return;
    }
    // 부모 컴포넌트(FormationPage)로 선택된 쿼터 목록을 전달합니다.
    onSubmit(selectedQuarters);
  };

  if (!isOpen) return null;

  return (
    <Modal
      title="공유할 쿼터 선택"
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button onClick={handleSubmit}>공유</Button>
        </>
      }
    >
      <div className="mt-4 space-y-2">
        {availableQuarters.length > 0 ? (
          availableQuarters.map((q) => (
            <label key={q} className="flex items-center gap-3 h-12 px-3.5 rounded-control bg-surface-1 cursor-pointer">
              <input
                type="checkbox"
                className="w-5 h-5 accent-accent"
                checked={selectedQuarters.includes(q)}
                onChange={() => handleToggleQuarter(q)}
              />
              <span className="text-body font-semibold text-ink">{q}쿼터</span>
            </label>
          ))
        ) : (
          <p className="text-sm text-ink-2 text-center py-4">공유할 포메이션이 없습니다.</p>
        )}
      </div>
    </Modal>
  );
};

export default ShareFormationModal;
