import React, { useEffect, useRef, useState } from 'react';
import { Ellipsis } from 'lucide-react';

const ITEM_HEIGHT = 44;
const MENU_PADDING = 8;

// 점 세 개 버튼과 메뉴. name은 무엇의 메뉴인지 알려주는 이름(선수, 팀)입니다.
// items: [{ label, icon, onSelect, isDanger }]
const MoreMenu = ({ name, items, className = 'text-ink-3 hover:text-ink' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isAbove, setIsAbove] = useState(false); // 화면 아래쪽에서는 메뉴를 위로 엽니다.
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
    const menuHeight = items.length * ITEM_HEIGHT + MENU_PADDING;
    setIsAbove(buttonRef.current.getBoundingClientRect().bottom + menuHeight > window.innerHeight);
    setIsOpen((prev) => !prev);
  };

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-label={`${name} 더보기`}
        className={`w-11 h-11 grid place-items-center transition-colors duration-150 ${className}`}
      >
        <Ellipsis className="w-5 h-5" />
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setIsOpen(false)} />
          <div
            className={`absolute right-2.5 z-40 w-37 p-1 rounded-card bg-surface-2 shadow-[0_0_0_1px_var(--color-surface-3),0_12px_28px_rgba(0,0,0,0.6)] ${
              isAbove ? 'bottom-full' : 'top-full'
            }`}
          >
            {items.map(({ label, icon, onSelect, isDanger }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onSelect();
                }}
                className={`w-full h-11 px-3 flex items-center justify-between text-sm font-semibold [&_svg]:size-4.5 not-first:border-t border-surface-3 ${
                  isDanger ? 'text-danger' : 'text-ink'
                }`}
              >
                {label}
                {icon}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default MoreMenu;
