import React, { useId } from 'react';
import { useCloseRequest } from '../../hooks/useCloseRequest';

// 모든 모달의 공통 틀. actions에 넣은 버튼은 같은 너비로 나란히 놓입니다.
// onClose: 뒤로가기를 했을 때.
// onBackdropClick: 창 바깥을 눌렀을 때. 없으면 바깥을 눌러도 닫히지 않습니다.
const Modal = ({ title, actions, onClose, onBackdropClick, children }) => {
  const titleId = useId();
  useCloseRequest(onClose);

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
