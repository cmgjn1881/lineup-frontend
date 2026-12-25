import React, { useId } from 'react';

// 모든 모달의 공통 틀. actions에 넣은 버튼은 같은 너비로 나란히 놓입니다.
// onBackdropClick: 창 바깥을 눌렀을 때. 없으면 버튼으로만 닫힙니다.
const Modal = ({ title, actions, onBackdropClick, children }) => {
  const titleId = useId();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5.5 bg-black/60 animate-fade-in motion-reduce:animate-none"
      onClick={(e) => e.target === e.currentTarget && onBackdropClick?.()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-sm max-h-full overflow-y-auto rounded-modal bg-surface-2 px-5 pt-6 pb-5 text-left"
      >
        <h3 id={titleId} className="text-lg leading-snug font-bold tracking-tight text-ink break-keep">
          {title}
        </h3>
        {children}
        <div className="mt-5.5 flex gap-2 [&>button]:flex-1">{actions}</div>
      </div>
    </div>
  );
};

export default Modal;
