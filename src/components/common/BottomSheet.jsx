import React, { useEffect, useId } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useDragToClose } from '../../hooks/useDragToClose';

// 아래에서 올라오는 시트의 공통 틀. 바깥을 누르거나 아래로 끌면(키보드는 Esc) 닫힙니다.
// 시트 안에서 화면이 바뀌면 onBack으로 돌아가기 버튼을, action으로 제목 오른쪽 버튼을 넣습니다.
const BottomSheet = ({
  title,
  onClose,
  onBack,
  action,
  backdropLabel,
  backdropClassName = 'bg-black/60',
  className = '',
  style,
  children,
}) => {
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
        style={style}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`absolute inset-x-0 bottom-0 md:max-w-md md:mx-auto flex flex-col rounded-t-[22px] bg-surface-1 pt-2 animate-slide-up motion-reduce:animate-none ${className}`}
      >
        <div data-drag-handle className="shrink-0 cursor-grab select-none active:cursor-grabbing">
          <div className="w-9 h-1.25 mx-auto mb-2 rounded-full bg-surface-3" />
          <div className="px-4.5 flex items-center">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="이전 화면으로 돌아가기"
                className="-ml-2.5 size-9 shrink-0 grid place-items-center text-ink-2"
              >
                <ChevronLeft size={20} />
              </button>
            )}
            <h2 id={titleId} className="flex-1 min-w-0 h-11 leading-11 text-lg font-bold text-ink truncate">
              {title}
            </h2>
            {action}
          </div>
        </div>
        {children}
      </div>
    </div>
  );
};

export default BottomSheet;
