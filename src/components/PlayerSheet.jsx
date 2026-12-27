import React, { useLayoutEffect, useRef, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import BottomSheet from './common/BottomSheet';
import Button from './common/Button';
import { useKeyboardInset } from '../hooks/useKeyboardInset';
import { getPositionGroup } from '../utils/positions';

const POSITIONS = ['GK', 'DF', 'MF', 'FW'];
const NAME_MAX_LENGTH = 50; // 서버의 저장 한도
const LABEL_CLASS = 'block mb-1 text-xs text-ink-3';
// 글자가 16px보다 작으면 iPhone에서 입력할 때 화면이 확대됩니다.
const INPUT_CLASS =
  'w-full h-13 low:h-11 rounded-control bg-surface-2 text-title text-ink placeholder:text-ink-3 caret-accent outline-none transition-colors duration-150 focus:bg-surface-3';

// 선수를 추가하거나 수정합니다. player가 없으면 추가입니다.
const PlayerSheet = ({ player, onClose, onSubmit, isSubmitting, error }) => {
  const [backNumber, setBackNumber] = useState(String(player?.backNumber ?? ''));
  const [name, setName] = useState(player?.name ?? '');
  const [position, setPosition] = useState(player?.position ?? '');
  const [isGuest, setIsGuest] = useState(!!player?.guest); // 용병은 등번호가 없고, 추가할 때만 고를 수 있습니다.
  const numberRef = useRef(null);
  const nameRef = useRef(null);
  const keyboardInset = useKeyboardInset();

  const isEditing = !!player;
  const isValid = !!name.trim() && !!position && (isGuest || Number(backNumber) >= 1);

  // 추가할 때는 바로 입력하도록 첫 입력칸(용병은 이름)에 커서를 둡니다.
  // 시트가 올라오는 중이므로 화면은 스크롤하지 않습니다.
  useLayoutEffect(() => {
    if (!isEditing) (isGuest ? nameRef : numberRef).current.focus({ preventScroll: true });
  }, [isEditing, isGuest]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValid || isSubmitting) return;
    onSubmit({ name: name.trim(), position, ...(isGuest ? { guest: true } : { backNumber: Number(backNumber) }) });
  };

  const handleNumberKeyDown = (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    nameRef.current.focus();
  };

  return (
    <BottomSheet
      title={!isEditing ? '선수 추가' : isGuest ? '용병 수정' : '선수 정보 수정'}
      action={
        !isEditing && (
          <label className="relative h-11 flex items-center gap-2 text-body font-semibold text-ink-2 has-checked:text-ink cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isGuest}
              onChange={(e) => setIsGuest(e.target.checked)}
              className="peer absolute inset-0 opacity-0 cursor-pointer"
            />
            <span
              aria-hidden="true"
              className="size-5.5 grid place-items-center rounded-[7px] border-[1.5px] border-ink-3 text-transparent peer-checked:border-white peer-checked:bg-white peer-checked:text-black peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-text"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={3.4} />
            </span>
            용병
          </label>
        )
      }
      onClose={onClose}
      backdropLabel="선수 입력 창 닫기"
      style={{ bottom: keyboardInset, maxHeight: `calc(100% - 1rem - ${keyboardInset}px)` }}
    >
      <form onSubmit={handleSubmit} className="px-4.5 pt-1 low:pt-0 pb-5 low:pb-3 overflow-y-auto overscroll-contain">
        <div className="flex gap-2">
          {!isGuest && (
            <label className="shrink-0 w-21">
              <span className={LABEL_CLASS}>등번호</span>
              <input
                ref={numberRef}
                type="text"
                inputMode="numeric"
                enterKeyHint="next"
                autoComplete="off"
                maxLength={2}
                value={backNumber}
                onChange={(e) => setBackNumber(e.target.value.replace(/\D/g, ''))}
                onKeyDown={handleNumberKeyDown}
                className={`${INPUT_CLASS} text-center text-xl font-semibold`}
              />
            </label>
          )}
          <label className="grow min-w-0">
            <span className={LABEL_CLASS}>이름</span>
            <input
              ref={nameRef}
              type="text"
              autoComplete="off"
              placeholder="예: 손흥민"
              maxLength={NAME_MAX_LENGTH}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`${INPUT_CLASS} px-3.5`}
            />
          </label>
        </div>

        <div role="group" aria-label="포지션" className="mt-3.5 low:mt-2.5">
          <span className={LABEL_CLASS} aria-hidden="true">
            포지션
          </span>
          <div className="p-0.75 grid grid-cols-4 gap-0.5 rounded-small bg-surface-2">
            {POSITIONS.map((item) => {
              const isSelected = getPositionGroup(position) === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPosition(item)}
                  aria-pressed={isSelected}
                  className={`h-10 rounded-[6px] text-sm font-semibold transition-colors duration-150 ${
                    isSelected ? 'bg-ink text-black' : 'text-ink-2'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={!isValid || isSubmitting}
          className="w-full mt-4.5 low:mt-3 disabled:opacity-100 disabled:bg-surface-3 disabled:text-ink-3"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" /> 처리 중...
            </>
          ) : isEditing ? (
            '저장'
          ) : (
            '추가'
          )}
        </Button>
      </form>
    </BottomSheet>
  );
};

export default PlayerSheet;
