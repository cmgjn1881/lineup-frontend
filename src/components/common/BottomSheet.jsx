import React, { useEffect, useId } from 'react';
import { useDragToClose } from '../../hooks/useDragToClose';

// 아래에서 올라오는 시트의 공통 틀. 바깥을 누르거나 아래로 끌면(키보드는 Esc) 닫힙니다.
const BottomSheet = ({ title, onClose, backdropLabel, backdropClassName = 'bg-black/60', className = '', children }) => {
  const titleId = useId();
  const sheetRef = useDragToClose(onClose);

  useEffect(() => {
    const handleKeyDown = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 animate-fade-in motion-reduce:animate-none">
      <button
        type="button"
        className={`absolute inset-0 w-full ${backdropClassName}`}
        onClick={onClose}
        aria-label={backdropLabel}
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`absolute inset-x-0 bottom-0 md:max-w-md md:mx-auto flex flex-col rounded-t-[22px] bg-surface-1 pt-2 animate-slide-up motion-reduce:animate-none ${className}`}
      >
        <div data-drag-handle className="shrink-0 cursor-grab select-none active:cursor-grabbing">
          <div className="w-9 h-1.25 mx-auto mb-2 rounded-full bg-surface-3" />
          <h2 id={titleId} className="px-4.5 h-11 leading-11 text-lg font-bold text-ink truncate">
            {title}
          </h2>
        </div>
        {children}
      </div>
    </div>
  );
};

export default BottomSheet;
