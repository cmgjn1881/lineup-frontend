import React from 'react';

// 목록을 불러오지 못했을 때의 한 줄 안내와 '다시 시도' 버튼
const LoadError = ({ message = '정보를 불러오지 못했어요', onRetry }) => (
  <p role="alert" className="pt-11.5 pb-7 text-center text-sm text-ink-2">
    {message}
    <button type="button" onClick={onRetry} className="h-11 px-2 font-semibold text-accent-text">
      다시 시도
    </button>
  </p>
);

export default LoadError;
