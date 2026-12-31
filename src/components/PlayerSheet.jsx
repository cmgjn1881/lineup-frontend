import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Check, Loader2 } from 'lucide-react';
import BottomSheet from './common/BottomSheet';
import Button from './common/Button';
import NumberPicker from './NumberPicker';
import { useKeyboardInset } from '../hooks/useKeyboardInset';
import { POSITION_GROUPS, getPositionGroup } from '../utils/positions';

const NAME_MAX_LENGTH = 50; // 서버의 저장 한도
const LABEL_CLASS = 'block mb-1 text-xs text-ink-3';
// 글자가 16px보다 작으면 iPhone에서 입력할 때 화면이 확대됩니다.
const INPUT_CLASS =
  'w-full h-13 low:h-11 rounded-control bg-surface-2 text-title text-ink placeholder:text-ink-3 caret-accent outline-none transition-colors duration-150 focus:bg-surface-3';

// 선수를 추가하거나 수정합니다. player가 없으면 추가입니다.
// players는 겹치는 등번호를 알려줄 팀 선수 목록이고, 불러오지 못했으면 null입니다.
const PlayerSheet = ({ player, players, onClose, onSubmit, isSubmitting, error }) => {
  const [backNumber, setBackNumber] = useState(String(player?.backNumber ?? ''));
  const [name, setName] = useState(player?.name ?? '');
  const [position, setPosition] = useState(player?.position ?? '');
  const [isGuest, setIsGuest] = useState(!!player?.guest); // 용병은 등번호가 없고, 추가할 때만 고를 수 있습니다.
  const [isPickerOpen, setIsPickerOpen] = useState(false); // 등번호를 번호판에서 고르는 중
  const numberRef = useRef(null);
  const nameRef = useRef(null);
  const ownerMessageId = useId();
  const keyboardInset = useKeyboardInset();

  const isEditing = !!player;
  const owners = Object.fromEntries(
    (players ?? []).filter(({ id, guest }) => !guest && id !== player?.id).map((other) => [other.backNumber, other])
  );
  const numberOwner = isGuest ? undefined : owners[Number(backNumber)]; // 입력한 등번호를 이미 쓰는 선수
  const isValid = !!name.trim() && !!position && (isGuest || (Number(backNumber) >= 1 && !numberOwner));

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

  const handleNumberSelect = (number) => {
    // 이어서 이름을 입력하도록 커서를 옮깁니다. iPhone은 누른 즉시 옮겨야 키보드가 올라옵니다.
    flushSync(() => {
      setBackNumber(String(number));
      setIsPickerOpen(false);
    });
    if (!name.trim()) nameRef.current.focus({ preventScroll: true });
  };

  const sheetProps = {
    onClose,
    backdropLabel: '선수 입력 창 닫기',
    style: { bottom: keyboardInset, maxHeight: `calc(100% - 1rem - ${keyboardInset}px)` },
  };

  if (isPickerOpen) {
    return (
      <BottomSheet title="등번호 선택" onBack={() => setIsPickerOpen(false)} {...sheetProps}>
        <NumberPicker value={Number(backNumber)} owners={owners} onSelect={handleNumberSelect} />
      </BottomSheet>
    );
  }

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
      {...sheetProps}
    >
      <form onSubmit={handleSubmit} className="px-4.5 pt-1 low:pt-0 pb-5 low:pb-3 overflow-y-auto overscroll-contain">
        <div className="flex gap-2">
          {!isGuest && (
            <div className={`relative shrink-0 ${players ? 'w-29' : 'w-21'}`}>
              <label>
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
                  aria-invalid={!!numberOwner}
                  aria-describedby={ownerMessageId}
                  className={`${INPUT_CLASS} text-center text-xl font-semibold aria-invalid:text-danger ${players ? 'pr-13' : ''}`}
                />
              </label>
              {players && (
                <button
                  type="button"
                  onClick={() => setIsPickerOpen(true)}
                  className="absolute right-0 bottom-0 w-13 h-13 low:h-11 text-xs font-semibold text-accent-text"
                >
                  번호판
                </button>
              )}
            </div>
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

        {/* 번호를 입력하는 동안 시트가 들썩이지 않도록 안내가 없어도 자리를 둡니다. */}
        <p id={ownerMessageId} aria-live="polite" className="h-5 low:h-4.5 text-xs leading-5 low:leading-4.5 text-danger truncate">
          {numberOwner && `${numberOwner.name} 선수가 쓰는 번호예요`}
        </p>

        <div role="group" aria-label="포지션" className="mt-1.5 low:mt-0">
          <span className={LABEL_CLASS} aria-hidden="true">
            포지션
          </span>
          <div className="p-0.75 grid grid-cols-4 gap-0.5 rounded-small bg-surface-2">
            {POSITION_GROUPS.map((item) => {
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
