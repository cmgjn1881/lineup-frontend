import React, { useLayoutEffect, useRef } from 'react';

const NUMBERS = Array.from({ length: 99 }, (_, index) => index + 1);

const getCellClass = (isSelected, owner) => {
  if (isSelected) return 'bg-accent text-white';
  return owner ? 'text-ink-3' : 'bg-surface-2 text-ink active:bg-surface-3';
};

// 1~99번 번호판. 다른 선수가 쓰는 번호는 흐리게 하고 이름을 함께 보여줍니다.
// owners는 { [등번호]: 선수 }입니다.
const NumberPicker = ({ value, owners, onSelect }) => {
  const listRef = useRef(null);
  const selectedRef = useRef(null);

  // 이미 고른 번호가 보이는 위치에서 시작합니다.
  useLayoutEffect(() => {
    const cell = selectedRef.current;
    if (cell) listRef.current.scrollTop = cell.offsetTop - (listRef.current.clientHeight - cell.offsetHeight) / 2;
  }, []);

  return (
    <>
      <p className="shrink-0 px-4.5 pb-3 text-[13px] text-ink-2">이름이 적힌 번호는 다른 선수가 쓰고 있어요</p>
      <div
        ref={listRef}
        className="relative h-90 min-h-0 px-4.5 pb-5 grid grid-cols-5 auto-rows-[3rem] gap-1.5 overflow-y-auto overscroll-contain"
      >
        {NUMBERS.map((number) => {
          const owner = owners[number];
          const isSelected = number === value && !owner;
          return (
            <button
              key={number}
              ref={isSelected ? selectedRef : undefined}
              type="button"
              disabled={!!owner}
              aria-pressed={isSelected}
              aria-label={owner ? `${number}번, ${owner.name} 선수` : `${number}번`}
              onClick={() => onSelect(number)}
              className={`min-w-0 px-1 flex flex-col items-center justify-center rounded-small text-title font-semibold leading-5 tabular-nums transition-colors duration-150 ${getCellClass(isSelected, owner)}`}
            >
              {number}
              {owner && <span className="max-w-full text-caption leading-4 font-medium text-ink-2 truncate">{owner.name}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
};

export default NumberPicker;
