import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './common/Button';
import WheelPicker from './common/WheelPicker';
import { WEEKDAYS, formatMatchDay, formatMatchTime, toLocalInput } from '../utils/matchInfo';

const DEFAULT_TIME = '08:00';
const MINUTE_STEP = 5;
const SHOW_TIME_DELAY_MS = 260; // 고른 날짜가 표시된 것을 보고 나서 시간으로 넘어갑니다.

const pad = (number) => String(number).padStart(2, '0');
const toDay = (date) => toLocalInput(date).slice(0, 10); // 'YYYY-MM-DD'
const range = (length, toValue) => Array.from({ length }, (_, index) => toValue(index));

const PERIODS = [
  { value: 0, label: '오전' },
  { value: 12, label: '오후' },
];
const HOURS = range(12, (index) => ({ value: (index + 1) % 12, label: index + 1 })); // 12시는 0으로 셉니다.

// 5분 단위로 고르되, 이미 저장된 시각이 5분 단위가 아니면 그 값도 남겨 둡니다.
const getMinutes = (savedMinute) =>
  [...new Set([...range(60 / MINUTE_STEP, (index) => index * MINUTE_STEP), savedMinute])]
    .sort((a, b) => a - b)
    .map((minute) => ({ value: minute, label: pad(minute) }));

const Calendar = ({ day, onSelect }) => {
  const now = new Date();
  const today = toDay(now);
  const [month, setMonth] = useState(() => {
    const [year, monthNumber] = (day || today).split('-').map(Number);
    return new Date(year, monthNumber - 1, 1);
  });
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const moveMonth = (offset) => setMonth(new Date(year, monthIndex + offset, 1));
  const dayAfter = (offset) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  const daysUntil = (weekday) => (weekday - now.getDay() + 7) % 7;
  const quickDates = [
    { label: '이번 토요일', date: dayAfter(daysUntil(6)) },
    { label: '이번 일요일', date: dayAfter(daysUntil(0)) },
    { label: '다음 토요일', date: dayAfter(daysUntil(6) + 7) },
  ];

  const getDayClass = (value) => {
    if (value === day) return 'bg-accent font-bold text-white';
    if (value === today) return 'ring-[1.5px] ring-inset ring-surface-3';
    return value < today ? 'text-ink-3' : '';
  };

  return (
    <>
      <div className="flex gap-1.5">
        {quickDates.map(({ label, date }) => {
          const isSelected = toDay(date) === day;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
                onSelect(toDay(date));
              }}
              className={`relative h-7.5 px-3 rounded-full text-[13px] font-semibold whitespace-nowrap after:absolute after:-inset-x-0.5 after:-inset-y-1.5
                ${isSelected ? 'bg-white text-black' : 'bg-surface-2 text-ink-2'}`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 mb-0.5 flex items-center">
        <p className="flex-1 text-body font-semibold text-ink" aria-live="polite">
          {year}년 {monthIndex + 1}월
        </p>
        <button
          type="button"
          onClick={() => moveMonth(-1)}
          aria-label="이전 달"
          className="w-10 h-9 grid place-items-center text-ink-2"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          onClick={() => moveMonth(1)}
          aria-label="다음 달"
          className="w-10 h-9 grid place-items-center text-ink-2"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="grid grid-cols-7 justify-items-center text-ink">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} className="h-6 leading-6 text-xs text-ink-3">
            {weekday}
          </span>
        ))}
        {range(new Date(year, monthIndex + 1, 0).getDate(), (index) => {
          const date = new Date(year, monthIndex, index + 1);
          const value = toDay(date);
          return (
            <button
              key={value}
              type="button"
              aria-label={formatMatchDay(date)}
              aria-pressed={value === day}
              onClick={() => onSelect(value)}
              style={index === 0 ? { gridColumnStart: date.getDay() + 1 } : undefined}
              className="w-full max-w-10 h-9.5 low:h-8 grid place-items-center"
            >
              <span
                className={`size-9 low:size-8 grid place-items-center rounded-full text-body tabular-nums ${getDayClass(value)}`}
              >
                {index + 1}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
};

const TimeWheels = ({ time, savedMinute, onChange }) => {
  const [hour, minute] = time.split(':').map(Number);
  // 휠 여러 개가 동시에 굴러가도 서로의 값을 덮어쓰지 않도록, 항상 최신 시각에서 바꿉니다.
  const change = (getNext) =>
    onChange((current) => {
      const [currentHour, currentMinute] = current.split(':').map(Number);
      const [nextHour, nextMinute] = getNext(currentHour, currentMinute);
      return `${pad(nextHour)}:${pad(nextMinute)}`;
    });

  return (
    <div className="relative mt-12 low:mt-6 grid grid-cols-3 mask-[linear-gradient(transparent,#000_40%,#000_60%,transparent)]">
      <div className="absolute inset-x-0 top-22 h-11 rounded-control bg-surface-2" />
      <WheelPicker
        label="오전/오후"
        options={PERIODS}
        value={hour - (hour % 12)}
        onChange={(value) => change((h, m) => [value + (h % 12), m])}
      />
      <WheelPicker
        label="시"
        options={HOURS}
        value={hour % 12}
        onChange={(value) => change((h, m) => [h - (h % 12) + value, m])}
      />
      <WheelPicker
        label="분"
        options={getMinutes(savedMinute)}
        value={minute}
        onChange={(value) => change((h) => [h, value])}
      />
    </div>
  );
};

// 저장 시트 안에서 경기 날짜와 시간을 고릅니다. value는 'YYYY-MM-DDTHH:mm'이고, 완료를 눌러야 반영됩니다.
const MatchTimePicker = ({ value, view, onViewChange, onConfirm }) => {
  const [savedDay = '', savedTime = ''] = value ? value.split('T') : [];
  const [day, setDay] = useState(savedDay);
  const [time, setTime] = useState(savedTime);
  const isDateView = view === 'date';

  const showTime = () => {
    if (!time) setTime(DEFAULT_TIME);
    onViewChange('time');
  };

  // 날짜를 처음 고르면 이어서 시간을 고르게 합니다.
  useEffect(() => {
    if (!day || time) return;
    const timer = setTimeout(() => {
      setTime(DEFAULT_TIME);
      onViewChange('time');
    }, SHOW_TIME_DELAY_MS);
    return () => clearTimeout(timer);
  }, [day, time, onViewChange]);

  const tabs = [
    { label: '날짜', isSelected: isDateView, text: day && formatMatchDay(`${day}T00:00`), onClick: () => onViewChange('date') },
    { label: '시간', isSelected: !isDateView, text: time && formatMatchTime(`${day}T${time}`), onClick: showTime },
  ];

  return (
    <>
      <div role="tablist" className="shrink-0 mx-4.5 mt-2 p-1 grid grid-cols-2 gap-1 rounded-card bg-canvas">
        {tabs.map(({ label, isSelected, text, onClick }) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={isSelected}
            disabled={!day && label === '시간'}
            onClick={onClick}
            className={`h-13 rounded-[10px] text-xs leading-normal text-ink-3 ${isSelected ? 'bg-surface-3' : ''}`}
          >
            {label}
            <span className={`block text-body font-semibold ${isSelected ? 'text-ink' : 'text-ink-2'}`}>
              {text || '선택'}
            </span>
          </button>
        ))}
      </div>

      {/* 날짜와 시간을 오가도 시트 높이가 바뀌지 않도록 높이를 고정합니다. */}
      <div className="h-87 low:h-77 px-4.5 pt-3.5 overflow-y-auto overscroll-contain">
        {isDateView ? (
          <Calendar day={day} onSelect={setDay} />
        ) : (
          <TimeWheels time={time} savedMinute={savedTime ? Number(savedTime.slice(3)) : 0} onChange={setTime} />
        )}
      </div>

      <div className="shrink-0 px-4.5 pt-3 pb-5">
        <Button className="w-full" disabled={!day || !time} onClick={() => onConfirm(`${day}T${time}`)}>
          완료
        </Button>
      </div>
    </>
  );
};

export default MatchTimePicker;
