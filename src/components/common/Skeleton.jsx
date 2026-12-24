import React from 'react';

// 처음 불러오는 동안 내용이 들어올 자리를 미리 보여줍니다.
const Skeleton = ({ className = '' }) => (
  <div className={`bg-surface-2 animate-pulse motion-reduce:animate-none ${className}`} aria-hidden="true" />
);

export default Skeleton;
