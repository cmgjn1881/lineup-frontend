import React from 'react';

// 블록마다 따로 반짝이지 않고 같은 빛이 화면 전체를 지나가도록, 본문(main) 안에서의 위치를 알려줍니다.
const alignLight = (element) => {
  const area = element?.closest('main');
  if (!area) return;

  const block = element.getBoundingClientRect();
  const { left, top } = area.getBoundingClientRect();
  element.style.setProperty('--shimmer-w', `${area.clientWidth}px`);
  element.style.setProperty('--shimmer-h', `${area.clientHeight}px`);
  element.style.setProperty('--shimmer-x', `${block.left - left}px`);
  element.style.setProperty('--shimmer-y', `${block.top - top}px`);
};

// 처음 불러오는 동안 내용이 들어올 자리. 불러오지 못하면 isStill로 빛을 멈추고 자리만 남깁니다.
export const ShimmerBox = ({ isStill = false, className = '' }) => (
  <div ref={alignLight} className={`${isStill ? 'bg-surface-2' : 'shimmer'} ${className}`} aria-hidden="true" />
);

// 글자 한 줄. 줄 높이(className)만큼 자리를 잡고 가운데에 막대(barClassName)를 둡니다.
export const ShimmerLine = ({ isStill, className = '', barClassName = '' }) => (
  <div className={`flex items-center ${className}`}>
    <ShimmerBox isStill={isStill} className={`rounded-[4px] ${barClassName}`} />
  </div>
);
