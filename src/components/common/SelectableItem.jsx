import React from 'react';
import { Check } from 'lucide-react';

// 어디를 눌러도 체크되는 목록의 한 칸. name은 화면을 읽어 주는 이름이고, checkClassName으로 체크 표시의 크기와 위치를 정합니다.
const SelectableItem = ({
  name,
  isSelected,
  disabled = false,
  onToggle,
  className = '',
  checkClassName = '',
  uncheckedClassName = 'border-ink-3',
  children,
}) => (
  <label className={`cursor-pointer select-none ${className}`}>
    <input
      type="checkbox"
      checked={isSelected}
      disabled={disabled}
      onChange={onToggle}
      aria-label={`${name} 선택`}
      className="peer sr-only"
    />
    {children}
    <span
      aria-hidden="true"
      className={`grid place-items-center rounded-small border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-text ${checkClassName} ${
        isSelected ? 'border-accent bg-accent text-white' : uncheckedClassName
      }`}
    >
      {isSelected && <Check strokeWidth={3} />}
    </span>
  </label>
);

export default SelectableItem;
