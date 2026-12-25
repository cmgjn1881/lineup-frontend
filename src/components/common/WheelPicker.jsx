import React, { useLayoutEffect, useRef } from 'react';

const ROW_HEIGHT = 44; // h-11

// 위아래로 굴려 가운데 줄의 값을 고르는 목록. 줄을 눌러도 그 값으로 굴러갑니다.
const WheelPicker = ({ label, options, value, onChange }) => {
  const listRef = useRef(null);
  const targetRef = useRef(null); // 눌러서 굴러가는 중인 줄. 지나치는 값은 고르지 않습니다.
  const selectedIndex = options.findIndex((option) => option.value === value);

  // 열릴 때 선택된 값을 가운데에 놓습니다. 이후에는 스크롤 위치가 값을 정합니다.
  const initialIndexRef = useRef(selectedIndex);
  useLayoutEffect(() => {
    listRef.current.scrollTop = initialIndexRef.current * ROW_HEIGHT;
  }, []);

  const handleScroll = () => {
    const row = Math.round(listRef.current.scrollTop / ROW_HEIGHT);
    const index = Math.max(0, Math.min(options.length - 1, row));
    if (targetRef.current !== null && targetRef.current !== index) return;
    targetRef.current = null;
    if (index !== selectedIndex) onChange(options[index].value);
  };

  const handleSelect = (index) => {
    if (index === selectedIndex) return;
    targetRef.current = index;
    onChange(options[index].value);
    listRef.current.scrollTo({ top: index * ROW_HEIGHT, behavior: 'smooth' });
  };

  const stopTarget = () => {
    targetRef.current = null;
  };

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label={label}
      tabIndex={0}
      data-no-sheet-drag
      onScroll={handleScroll}
      onPointerDown={stopTarget}
      onWheel={stopTarget}
      onKeyDown={stopTarget}
      className="relative h-55 py-22 overflow-y-auto overscroll-contain snap-y snap-mandatory outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:underline underline-offset-4"
    >
      {options.map((option, index) => {
        const isSelected = index === selectedIndex;
        return (
          <div
            key={option.value}
            role="option"
            aria-selected={isSelected}
            onClick={() => handleSelect(index)}
            className={`h-11 leading-11 snap-center text-center text-xl tabular-nums cursor-pointer select-none
              ${isSelected ? 'font-bold text-ink' : 'text-ink-3'}`}
          >
            {option.label}
          </div>
        );
      })}
    </div>
  );
};

export default WheelPicker;
