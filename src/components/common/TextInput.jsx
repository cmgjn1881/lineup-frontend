import React from 'react';

// 글자가 16px보다 작으면 iPhone에서 입력할 때 화면이 확대됩니다.
const TextInput = ({ className = '', ...props }) => (
  <input
    {...props}
    className={`w-full h-11.5 px-3.5 rounded-control bg-surface-1 text-title text-ink placeholder:text-ink-3
      outline-none focus:ring-2 focus:ring-accent ${className}`}
  />
);

export default TextInput;
