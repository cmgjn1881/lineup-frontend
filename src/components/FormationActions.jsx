import React from 'react';
import { ChartNoAxesColumn, RotateCcw, Share } from 'lucide-react';
import Button from './common/Button';

const TOOL_BUTTON =
  'w-13 min-h-11 flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold text-ink-2 hover:text-ink transition duration-150 active:scale-98';

// 포메이션 화면 맨 아래의 버튼들. 낮은 화면에서는 선수 목록이 없으므로 출전 현황 버튼을 여기에 둡니다.
const FormationActions = ({ isLowScreen, onReset, onOpenStatus, onShare, onSave }) => (
  <div className="mt-2.5 px-3.5 flex items-center gap-1">
    <button type="button" onClick={onReset} className={TOOL_BUTTON} aria-label="포메이션 초기화">
      <RotateCcw className="w-5.5 h-5.5" strokeWidth={1.8} />
      초기화
    </button>
    {isLowScreen && (
      <button type="button" onClick={onOpenStatus} className={TOOL_BUTTON}>
        <ChartNoAxesColumn className="w-5.5 h-5.5" strokeWidth={1.8} />
        출전 현황
      </button>
    )}
    <button type="button" onClick={onShare} className={TOOL_BUTTON} aria-label="포메이션 공유">
      <Share className="w-5.5 h-5.5" strokeWidth={1.8} />
      공유
    </button>
    <Button onClick={onSave} className="grow ml-1.5" aria-label="포메이션 저장하기">
      저장하기
    </Button>
  </div>
);

export default FormationActions;
