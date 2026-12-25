import React from 'react';
import { ArrowDown } from 'lucide-react';

// 배정된 선수를 자리에서 빼는 버튼
const RemoveButton = ({ onClick, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`shrink-0 rounded-control flex items-center gap-1 text-[13px] font-semibold ${className}`}
  >
    <ArrowDown className="w-4 h-4" />
    내리기
  </button>
);

export default RemoveButton;
