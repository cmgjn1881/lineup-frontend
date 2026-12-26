import React, { useEffect, useRef, useState } from 'react';
import { Ellipsis, Pencil, Trash2 } from 'lucide-react';

const MENU_HEIGHT = 96;
const ITEM = 'w-full h-11 px-3 flex items-center justify-between text-sm font-semibold';

// 선수 오른쪽의 점 세 개 버튼과 수정·삭제 메뉴
const PlayerMenu = ({ playerName, onEdit, onDelete }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isAbove, setIsAbove] = useState(false); // 화면 아래쪽 선수는 메뉴를 위로 엽니다.
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const close = () => setIsOpen(false);
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      close();
      buttonRef.current.focus();
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', close, true); // 목록을 스크롤하면 닫습니다.
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', close, true);
    };
  }, [isOpen]);

  const toggle = () => {
    setIsAbove(buttonRef.current.getBoundingClientRect().bottom + MENU_HEIGHT > window.innerHeight);
    setIsOpen((prev) => !prev);
  };

  const select = (action) => () => {
    setIsOpen(false);
    action();
  };

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-label={`${playerName} 더보기`}
        className="w-11 h-11 grid place-items-center text-ink-3 hover:text-ink transition-colors duration-150"
      >
        <Ellipsis className="w-5 h-5" />
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div
            className={`absolute right-2.5 z-20 w-37 p-1 rounded-card bg-surface-2 shadow-[0_0_0_1px_var(--color-surface-3),0_12px_28px_rgba(0,0,0,0.6)] ${
              isAbove ? 'bottom-full' : 'top-full'
            }`}
          >
            <button type="button" onClick={select(onEdit)} className={`${ITEM} text-ink`}>
              수정
              <Pencil className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={select(onDelete)} className={`${ITEM} border-t border-surface-3 text-danger`}>
              삭제
              <Trash2 className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default PlayerMenu;
