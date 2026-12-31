import React from 'react';
import PitchField from './PitchField';
import Shirt from './Shirt';
import { POSITION_GROUPS, compareNumbers, getPositionGroup } from '../utils/positions';
import { POSITION_TEXT_COLORS } from '../utils/positionStyles';
import { getPlayingTable } from '../utils/quarters';

// 카드는 항상 이 크기로 그리고, 화면에서는 바깥 요소가 확대·축소합니다. 그래서 기기와 상관없이 같은 이미지가 나옵니다.
export const CARD_WIDTH = 304;
export const CARD_HEIGHT = 380;

// 유니폼 위아래에 지금 서 있는 자리(ST, RW 등)와 이름을 표시합니다. 맨 위나 아래에 있어도 잘리지 않게 합니다.
const MiniPitch = ({ players }) => (
  <div className="relative h-full w-full overflow-hidden rounded-[6px] bg-grass-a">
    <PitchField />
    {players.map((player) => (
      <div
        key={player.id}
        className="absolute w-9 flex flex-col items-center -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${player.x}%`, top: `clamp(21px, ${player.y}%, 100% - 21px)` }}
      >
        <span className="text-[7px] leading-2 font-bold text-share-accent">{player.posKey}</span>
        <Shirt
          number={player.backNumber}
          isGoalkeeper={player.posKey === 'GK'}
          isGuest={player.guest}
          className="w-5.5 h-5.5"
        />
        <span className="max-w-full text-[8px] leading-2.5 font-semibold text-white truncate">{player.name}</span>
      </div>
    ))}
  </div>
);

const Card = ({ ref, teamName, matchDate, title, subtitle, children }) => (
  <div
    ref={ref}
    className="flex flex-col overflow-hidden bg-share-card text-ink"
    style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
  >
    <div className="px-3.5 pt-3 flex justify-between gap-3 text-[10px] leading-3 font-bold tracking-[.06em] text-share-accent">
      <span className="min-w-0 truncate uppercase">{teamName}</span>
      <span className="shrink-0">{matchDate}</span>
    </div>
    <h3 className="px-3.5 pt-1.5 font-number text-[38px] leading-9 font-extrabold italic tracking-[.01em]">{title}</h3>
    <p className="px-3.5 pt-0.5 mb-2.5 h-4.5 text-caption text-share-text truncate">{subtitle}</p>
    {children}
  </div>
);

// 용병은 등번호가 없으므로 용병 유니폼으로 표시합니다.
const PlayerNumber = ({ player }) =>
  player.guest ? (
    <Shirt isGuest isGoalkeeper={player.posKey === 'GK'} className="w-2.75 h-2.75 ml-auto" />
  ) : (
    player.backNumber
  );

const byPosition = (a, b) =>
  POSITION_GROUPS.indexOf(getPositionGroup(a.posKey)) - POSITION_GROUPS.indexOf(getPositionGroup(b.posKey)) ||
  compareNumbers(a.backNumber, b.backNumber);

// 한 쿼터의 선발 명단. players는 자리에 배정된 선수입니다.
export const QuarterCard = ({ quarter, players, referee, opponent, place, ...card }) => (
  <Card
    {...card}
    title="STARTING XI"
    subtitle={[`${quarter}쿼터`, opponent && `vs ${opponent}`, place].filter(Boolean).join(' · ')}
  >
    <div className="grow min-h-0 px-3.5 pb-2.5 grid grid-cols-[1fr_92px] gap-2.5">
      <MiniPitch players={players} />
      <ol className="min-h-0 py-0.5 grid grid-rows-11">
        {[...players].sort(byPosition).map((player) => (
          <li key={player.id} className="min-w-0 flex items-center gap-1.5 text-[10.5px] leading-4">
            <span className="w-4 shrink-0 text-right font-number text-[13px] font-bold text-share-accent">
              <PlayerNumber player={player} />
            </span>
            <span className="grow min-w-0 truncate">{player.name}</span>
            <span className="shrink-0 text-[9px] text-share-muted">{getPositionGroup(player.posKey)}</span>
          </li>
        ))}
      </ol>
    </div>
    {referee && (
      <p className="shrink-0 px-3.5 py-2 bg-accent text-right text-[10px] leading-3.5 font-semibold text-white">
        심판 {referee}
      </p>
    )}
  </Card>
);

const TABLE_HEIGHT = 256; // 출전표에서 선수 줄이 쓸 수 있는 높이
const MAX_ROW_HEIGHT = 22;
const MAX_ROWS = 18; // 선수가 이보다 많으면 표를 두 단으로 나눕니다.

const PlayingTable = ({ quarters, rows, rowHeight, isNarrow }) => (
  <table className="w-full h-fit table-fixed border-collapse">
    <colgroup>
      <col className={isNarrow ? 'w-3.5' : 'w-5'} />
      <col />
      {quarters.map((quarter) => (
        <col key={quarter} className={isNarrow ? 'w-4.5' : 'w-10'} />
      ))}
    </colgroup>
    <thead>
      <tr className="h-4 text-[11px] leading-4 text-share-accent">
        <td colSpan={2} />
        {quarters.map((quarter) => (
          <th key={quarter} scope="col" className="p-0 font-number font-bold">
            {quarter}Q
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map(({ player, positions }) => (
        <tr
          key={player.dbPlayerId}
          className="border-t border-white/8"
          style={{ height: rowHeight, fontSize: Math.min(isNarrow ? 9 : 11, rowHeight - 3), lineHeight: 1 }}
        >
          <td className="p-0 text-right font-number font-bold text-share-accent">
            <PlayerNumber player={player} />
          </td>
          <th scope="row" className={`p-0 text-left font-semibold ${isNarrow ? 'pl-1' : 'pl-2'}`}>
            <span className="block py-px truncate">{player.name}</span>
          </th>
          {quarters.map((quarter) => {
            const position = positions[quarter];
            return (
              <td
                key={quarter}
                className={`p-0 text-center font-bold ${isNarrow ? 'text-[7px]' : 'text-[9px]'} ${
                  POSITION_TEXT_COLORS[getPositionGroup(position)] ?? 'text-share-muted'
                }`}
              >
                {position ?? '-'}
              </td>
            );
          })}
        </tr>
      ))}
    </tbody>
  </table>
);

// 선수마다 어느 쿼터에 어느 자리에서 뛰는지 보여주는 출전표. 선수가 있는 쿼터만 담습니다.
export const PlayingTableCard = ({ playersByQuarter, opponent, place, ...card }) => {
  const { quarters, rows } = getPlayingTable(playersByQuarter);
  const isNarrow = rows.length > MAX_ROWS;
  const rowCount = isNarrow ? Math.ceil(rows.length / 2) : rows.length;
  const tables = isNarrow ? [rows.slice(0, rowCount), rows.slice(rowCount)] : [rows];
  const rowHeight = Math.min(MAX_ROW_HEIGHT, TABLE_HEIGHT / rowCount);

  return (
    <Card {...card} title="LINE UP" subtitle={['출전표', opponent && `vs ${opponent}`, place].filter(Boolean).join(' · ')}>
      <div className="grow min-h-0 px-3.5 flex gap-3">
        {tables.map((tableRows, index) => (
          <div key={index} className="grow basis-0 min-w-0">
            <PlayingTable quarters={quarters} rows={tableRows} rowHeight={rowHeight} isNarrow={isNarrow} />
          </div>
        ))}
      </div>
    </Card>
  );
};
