import React from 'react';
import PositionTag from './common/PositionTag';
import { getPositionGroup } from '../utils/positions';

const QUARTERS = [1, 2, 3, 4];
const ROW = 'px-4.5 grid grid-cols-[30px_1fr_34px_repeat(4,22px)] gap-1.5 items-center';

const Stat = ({ label, value, unit = '' }) => (
  <span>
    {label} <b className="text-ink">{value}</b>
    {unit}
  </span>
);

// 선수별 출전 쿼터를 아래에서 올라오는 시트로 보여줍니다. 적게 뛴 선수가 위에 옵니다.
const QuarterStatusSheet = ({ players, quartersByPlayer, onClose }) => {
  const rows = players
    .map((player) => ({ ...player, quarters: quartersByPlayer[player.id] ?? [] }))
    .sort((a, b) => a.quarters.length - b.quarters.length || a.number - b.number);

  const fieldCounts = rows
    .filter((player) => getPositionGroup(player.position) !== 'GK')
    .map((player) => player.quarters.length);
  const average = fieldCounts.reduce((sum, count) => sum + count, 0) / fieldCounts.length;

  return (
    <div className="fixed inset-0 z-50 animate-fade-in motion-reduce:animate-none">
      <button type="button" className="absolute inset-0 w-full bg-black/60" onClick={onClose} aria-label="출전 현황 닫기" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quarter-status-title"
        className="absolute inset-x-0 bottom-0 md:max-w-md md:mx-auto max-h-[82%] flex flex-col rounded-t-[22px] bg-surface-1 pt-2 animate-slide-up motion-reduce:animate-none"
      >
        <div className="w-9 h-1.25 mx-auto mb-2 rounded-full bg-surface-3 shrink-0" />
        <div className="px-4.5 flex items-center justify-between">
          <h2 id="quarter-status-title" className="text-lg font-bold text-ink">
            출전 현황
          </h2>
          <button type="button" onClick={onClose} className="h-11 text-body font-semibold text-ink-2">
            닫기
          </button>
        </div>

        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-2">등록된 선수가 없습니다.</p>
        ) : (
          <>
            {fieldCounts.length > 0 && (
              <div className="px-4.5 pt-1 pb-4 flex gap-4.5 text-[13px] text-ink-3">
                <Stat label="평균" value={average.toFixed(1)} unit="쿼터" />
                <Stat label="최소" value={Math.min(...fieldCounts)} />
                <Stat label="최대" value={Math.max(...fieldCounts)} />
                <span className="ml-auto">필드 선수 기준</span>
              </div>
            )}
            <div className={`${ROW} pb-1.5 border-b border-line text-caption font-semibold text-ink-3`}>
              <span className="text-center">No</span>
              <span>이름</span>
              <span>포지션</span>
              {QUARTERS.map((quarter) => (
                <span key={quarter} className="text-center">
                  {quarter}Q
                </span>
              ))}
            </div>
            <ul className="overflow-y-auto overscroll-contain pb-6">
              {rows.map((player) => (
                <li key={player.id} className={`${ROW} py-2`}>
                  <span className="font-number font-bold text-[17px] text-center text-ink-2">{player.number}</span>
                  <span className="text-sm font-semibold text-ink truncate">{player.name}</span>
                  <PositionTag position={player.position} />
                  {QUARTERS.map((quarter) => {
                    const isPlaying = player.quarters.includes(quarter);
                    return (
                      <span
                        key={quarter}
                        role="img"
                        aria-label={`${quarter}쿼터 ${isPlaying ? '출전' : '미출전'}`}
                        className={`h-5.5 rounded-tag ${isPlaying ? 'bg-accent' : 'bg-surface-3'}`}
                      />
                    );
                  })}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
};

export default QuarterStatusSheet;
