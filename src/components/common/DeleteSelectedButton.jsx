import React from 'react';
import Button from './Button';

// 고른 항목을 한 번에 삭제하는 버튼. 고른 것이 없으면 emptyText를 보여줍니다.
const DeleteSelectedButton = ({ count, unit, emptyText, isDeleting, disabled = false, onClick }) => (
  <Button
    variant="danger"
    onClick={onClick}
    disabled={count === 0 || isDeleting || disabled}
    className="w-full disabled:opacity-100 disabled:bg-surface-3 disabled:text-ink-3"
  >
    {isDeleting ? '삭제 중...' : count > 0 ? `${count}${unit} 삭제` : emptyText}
  </Button>
);

export default DeleteSelectedButton;
