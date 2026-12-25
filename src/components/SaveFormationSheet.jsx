import React, { useState } from 'react';
import BottomSheet from './common/BottomSheet';
import Button from './common/Button';
import MatchTimePicker from './MatchTimePicker';
import { MATCH_TEXT_MAX_LENGTH, formatMatchDay, formatMatchTime } from '../utils/matchInfo';

const FIELD_CLASS = 'flex flex-col justify-center w-full h-15 px-3.5 rounded-control bg-surface-2 text-left';
const LABEL_CLASS = 'block text-xs text-ink-3';

// 글자가 16px보다 작으면 iPhone에서 입력할 때 화면이 확대됩니다.
const TextField = ({ label, required, ...props }) => (
  <label className={`${FIELD_CLASS} cursor-text focus-within:ring-2 focus-within:ring-accent`}>
    <span className={LABEL_CLASS}>
      {label}
      {required && <span className="ml-1 font-semibold text-accent-text">필수</span>}
    </span>
    <input
      type="text"
      required={required}
      {...props}
      className="block w-full h-7 bg-transparent text-title font-medium text-ink placeholder:text-ink-3 outline-none"
    />
  </label>
);

const PickerField = ({ label, value, placeholder, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`${FIELD_CLASS} focus-visible:outline-2 focus-visible:outline-accent-text`}
  >
    <span className={LABEL_CLASS}>{label}</span>
    <span className={`block h-7 leading-7 text-title font-medium truncate ${value ? 'text-ink' : 'text-ink-3'}`}>
      {value || placeholder}
    </span>
  </button>
);

// 포메이션 이름과 경기 정보를 입력하고 저장합니다. 날짜와 시간은 같은 시트 안에서 화면을 바꿔 고릅니다.
const SaveFormationSheet = ({ onClose, onConfirm, name, onNameChange, match, onMatchChange }) => {
  const [pickerView, setPickerView] = useState(null); // 'date' | 'time' | null(입력 화면)

  const handleMatchChange = (e) => onMatchChange({ ...match, [e.target.name]: e.target.value });
  const handleMatchAtChange = (matchAt) => {
    onMatchChange({ ...match, matchAt });
    setPickerView(null);
  };

  const pickerHeader = pickerView && {
    title: '경기 날짜와 시간',
    onBack: () => setPickerView(null),
    action: match.matchAt && (
      <button
        type="button"
        onClick={() => handleMatchAtChange('')}
        className="shrink-0 h-9 pl-3 text-[13px] font-semibold text-ink-2"
      >
        지우기
      </button>
    ),
  };

  return (
    <BottomSheet
      title="포메이션 저장"
      {...pickerHeader}
      onClose={onClose}
      backdropLabel="저장 창 닫기"
      className="max-h-[calc(100%-1rem)]"
    >
      {pickerView ? (
        <MatchTimePicker
          value={match.matchAt}
          view={pickerView}
          onViewChange={setPickerView}
          onConfirm={handleMatchAtChange}
        />
      ) : (
        <div className="px-4.5 pb-5 overflow-y-auto overscroll-contain">
          <p className="text-[13px] text-ink-2">경기 정보는 비워 두어도 저장할 수 있어요</p>
          <div className="mt-4 grid gap-2">
            <TextField
              label="포메이션 이름"
              required
              placeholder="예: 공격형 4-3-3"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
            />
            <div className="grid grid-cols-[1.3fr_1fr] gap-2">
              <PickerField
                label="날짜"
                placeholder="날짜 선택"
                value={match.matchAt && formatMatchDay(match.matchAt)}
                onClick={() => setPickerView('date')}
              />
              <PickerField
                label="시간"
                placeholder="시간 선택"
                value={match.matchAt && formatMatchTime(match.matchAt)}
                onClick={() => setPickerView(match.matchAt ? 'time' : 'date')}
              />
            </div>
            <TextField
              label="상대 팀"
              name="opponent"
              placeholder="예: 강남 유나이티드"
              maxLength={MATCH_TEXT_MAX_LENGTH}
              value={match.opponent}
              onChange={handleMatchChange}
            />
            <TextField
              label="장소"
              name="matchPlace"
              placeholder="예: 탄천 풋살장"
              maxLength={MATCH_TEXT_MAX_LENGTH}
              value={match.matchPlace}
              onChange={handleMatchChange}
            />
          </div>
          <Button className="w-full mt-4" onClick={onConfirm} disabled={!name.trim()}>
            저장
          </Button>
        </div>
      )}
    </BottomSheet>
  );
};

export default SaveFormationSheet;
