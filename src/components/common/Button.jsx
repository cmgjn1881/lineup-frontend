import React from 'react';

const VARIANTS = {
  primary: 'bg-accent text-white', // 저장, 적용
  neutral: 'bg-white text-black', // 이동, 일반 확인
  secondary: 'bg-surface-3 text-ink', // 취소, 닫기
  danger: 'bg-danger text-white', // 삭제, 탈퇴처럼 되돌릴 수 없는 동작
};

const Button = ({ variant = 'primary', type = 'button', className = '', children, ...props }) => (
  <button
    type={type}
    {...props}
    className={`h-11.5 px-4 rounded-control flex items-center justify-center gap-1.5 text-body font-bold whitespace-nowrap
      transition duration-150 active:scale-98 disabled:opacity-40 disabled:active:scale-100
      focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text
      ${VARIANTS[variant]} ${className}`}
  >
    {children}
  </button>
);

export default Button;
