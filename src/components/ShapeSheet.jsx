import React from 'react';
import BottomSheet from './common/BottomSheet';
import PitchField from './PitchField';
import { SHAPES } from '../utils/shapes';
import { SLOT_ZONES_BOUNDS } from '../utils/formationConstants';

const KEEPER = { x: SLOT_ZONES_BOUNDS.GK.centerX, y: SLOT_ZONES_BOUNDS.GK.centerY };

// 대형을 골라 지금 쿼터의 선수 위치를 한 번에 맞춥니다.
const ShapeSheet = ({ quarter, currentShape, onSelect, onClose }) => (
  <BottomSheet title="대형 바꾸기" onClose={onClose} backdropLabel="대형 바꾸기 닫기" className="max-h-[82%]">
    <p className="px-4.5 pb-2 text-[13px] text-ink-2">{quarter}쿼터 선수들의 위치만 바뀌고, 배정은 그대로예요.</p>
    <div className="px-4.5 pt-1 pb-6 grid grid-cols-4 gap-x-2 gap-y-3 overflow-y-auto overscroll-contain">
      {SHAPES.map((shape) => {
        const isCurrent = shape === currentShape;
        return (
          <button
            key={shape.name}
            type="button"
            aria-pressed={isCurrent}
            onClick={() => onSelect(shape)}
            className="flex flex-col gap-1.5 text-[13px] font-semibold transition duration-150 active:scale-98"
          >
            <span
              aria-hidden="true"
              className={`relative block w-full aspect-4/5 overflow-hidden rounded-small ${
                isCurrent ? 'outline-2 outline-offset-1 outline-accent' : ''
              }`}
            >
              <PitchField />
              {[KEEPER, ...shape.spots].map(({ x, y }) => (
                <span
                  key={`${x}-${y}`}
                  className={`absolute size-2 -translate-1/2 rounded-full ${y === KEEPER.y ? 'bg-kit-gk' : 'bg-accent-text'}`}
                  style={{ left: `${x}%`, top: `${y}%` }}
                />
              ))}
            </span>
            <span className={`w-full text-center ${isCurrent ? 'text-accent-text' : 'text-ink'}`}>{shape.name}</span>
          </button>
        );
      })}
    </div>
  </BottomSheet>
);

export default ShapeSheet;
